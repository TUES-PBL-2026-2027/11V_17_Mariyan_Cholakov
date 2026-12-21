package bg.deuce.match.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.DisputeResolution;
import bg.deuce.match.domain.IllegalMatchTransitionException;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.domain.Score;
import bg.deuce.match.repository.DisputeRepository;
import bg.deuce.match.repository.MatchRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Disputing a score, and a group admin settling the dispute. */
@Service
public class DisputeService {

  private final MatchRepository matches;
  private final DisputeRepository disputes;
  private final MatchAccess access;
  private final GroupService groupService;
  private final MatchConfirmedPublisher confirmedPublisher;
  private final MatchDetailsAssembler assembler;
  private final Clock clock;

  public DisputeService(
      MatchRepository matches,
      DisputeRepository disputes,
      MatchAccess access,
      GroupService groupService,
      MatchConfirmedPublisher confirmedPublisher,
      MatchDetailsAssembler assembler,
      Clock clock) {
    this.matches = matches;
    this.disputes = disputes;
    this.access = access;
    this.groupService = groupService;
    this.confirmedPublisher = confirmedPublisher;
    this.assembler = assembler;
    this.clock = clock;
  }

  /**
   * A match with no live group has nobody to settle it, so it is voided at once, in the same
   * transaction.
   */
  @Transactional
  public MatchDetails dispute(Long callerId, Long matchId, DisputeReport report) {
    var now = clock.instant();
    // The group is locked before the match, in the same order as deleting a group (group, then its
    // disputed matches), so a dispute and a deletion at the same moment run one after the other.
    // Only the group id is read first: loading the match itself before the lock could leave a stale
    // copy in the session.
    var liveGroup = matches.findGroupIdById(matchId).map(groupService::isActive).orElse(false);
    var match = access.findForUpdate(callerId, matchId);
    match.dispute(callerId, now);
    var dispute = Dispute.raise(match.getId(), callerId, report);
    if (!liveGroup) {
      match.voidMatch();
      dispute.resolve(DisputeResolution.VOIDED, null, now);
    }
    disputes.save(dispute);
    return assembler.assemble(match, callerId);
  }

  /**
   * Only an admin of the match's group. An admin who played in the match may settle it too: friend
   * groups often have a single admin, and shutting them out would leave the dispute stuck.
   */
  @Transactional
  public MatchDetails resolve(Long adminId, Long matchId, DisputeResolution outcome) {
    var now = clock.instant();
    var match = matches.findByIdForUpdate(matchId).orElseThrow(MatchNotFoundException::new);
    if (match.getGroupId() == null) {
      throw new MatchNotFoundException();
    }
    groupService.requireAdmin(adminId, match.getGroupId());
    var dispute = disputeOf(match);
    applyOutcome(match, dispute, outcome, now);
    dispute.resolve(outcome, adminId, now);
    if (match.isConfirmed()) {
      confirmedPublisher.publish(match);
    }
    return assembler.assemble(match, adminId);
  }

  // The state refuses a match that is not disputed, so a wrong state is a 409 from the match.
  private static void applyOutcome(
      Match match, Dispute dispute, DisputeResolution outcome, Instant now) {
    switch (outcome) {
      case KEPT_SCORE -> match.resolve(null, now);
      case USED_PROPOSAL -> match.resolve(proposalOf(dispute), now);
      case VOIDED -> match.voidMatch();
    }
  }

  private static Score proposalOf(Dispute dispute) {
    return dispute
        .proposal()
        .orElseThrow(
            () -> new IllegalMatchTransitionException("This dispute has no proposed score to use"));
  }

  // A match that was never disputed has none; it is refused like any other wrong-state action.
  private Dispute disputeOf(Match match) {
    return disputes
        .findByMatchId(match.getId())
        .orElseThrow(() -> new IllegalMatchTransitionException("resolve", match.getStatus()));
  }
}
