package bg.deuce.match.service;

import bg.deuce.common.Paging;
import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.DisputeResolution;
import bg.deuce.match.domain.IllegalMatchTransitionException;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.repository.DisputeRepository;
import bg.deuce.match.repository.MatchRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Limit;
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
  private final MatchEventPublisher eventPublisher;
  private final MatchDetailsAssembler assembler;
  private final Clock clock;

  public DisputeService(
      MatchRepository matches,
      DisputeRepository disputes,
      MatchAccess access,
      GroupService groupService,
      MatchConfirmedPublisher confirmedPublisher,
      MatchEventPublisher eventPublisher,
      MatchDetailsAssembler assembler,
      Clock clock) {
    this.matches = matches;
    this.disputes = disputes;
    this.access = access;
    this.groupService = groupService;
    this.confirmedPublisher = confirmedPublisher;
    this.eventPublisher = eventPublisher;
    this.assembler = assembler;
    this.clock = clock;
  }

  /**
   * A match with no live group has nobody to settle it, so it is voided at once, in the same
   * transaction.
   */
  @Transactional
  public MatchDetails dispute(Long callerId, Long matchId, DisputeReport report) {
    Instant now = clock.instant();
    // The group is locked before the match, in the same order as deleting a group (group, then its
    // disputed matches), so a dispute and a deletion at the same moment run one after the other.
    // Only the group id is read first: loading the match itself before the lock could leave a stale
    // copy in the session.
    boolean liveGroup = matches.findGroupIdById(matchId).map(groupService::isActive).orElse(false);
    Match match = access.findForUpdate(callerId, matchId);
    match.dispute(callerId, now);
    Dispute dispute = Dispute.raise(match.getId(), callerId, report);
    if (!liveGroup) {
      match.voidMatch();
      dispute.resolve(DisputeResolution.VOIDED, null, now);
      eventPublisher.voided(match);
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
    Instant now = clock.instant();
    Match match = matches.findByIdForUpdate(matchId).orElseThrow(MatchNotFoundException::new);
    if (match.getGroupId() == null) {
      throw new MatchNotFoundException();
    }
    groupService.requireAdmin(adminId, match.getGroupId());
    Dispute dispute = disputeOf(match);
    outcome.applyTo(match, dispute, now);
    dispute.resolve(outcome, adminId, now);
    if (match.isConfirmed()) {
      confirmedPublisher.publish(match);
    }
    eventPublisher.disputeResolved(match, outcome, adminId);
    return assembler.assemble(match, adminId);
  }

  /** What waits for an admin of the group, who need not have played in any of it. */
  @Transactional(readOnly = true)
  public List<MatchDetails> openDisputes(Long adminId, Long groupId) {
    groupService.requireAdmin(adminId, groupId);
    // No paging: an admin settles these, and the next ones move up into the list.
    var waiting = matches.findDisputedOfGroup(groupId, Limit.of(Paging.MAX_SIZE));
    return assembler.assembleAll(waiting, adminId);
  }

  // A match that was never disputed has none; it is refused like any other wrong-state action.
  private Dispute disputeOf(Match match) {
    return disputes
        .findByMatchId(match.getId())
        .orElseThrow(() -> new IllegalMatchTransitionException("resolve", match.getStatus()));
  }
}
