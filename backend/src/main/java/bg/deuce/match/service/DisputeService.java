package bg.deuce.match.service;

import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.IllegalMatchTransitionException;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.repository.DisputeRepository;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Disputing a score, and the other side accepting or rejecting the one proposed instead. */
@Service
public class DisputeService {

  private final DisputeRepository disputes;
  private final MatchAccess access;
  private final MatchConfirmedPublisher confirmedPublisher;
  private final MatchEventPublisher eventPublisher;
  private final MatchDetailsAssembler assembler;
  private final Clock clock;

  public DisputeService(
      DisputeRepository disputes,
      MatchAccess access,
      MatchConfirmedPublisher confirmedPublisher,
      MatchEventPublisher eventPublisher,
      MatchDetailsAssembler assembler,
      Clock clock) {
    this.disputes = disputes;
    this.access = access;
    this.confirmedPublisher = confirmedPublisher;
    this.eventPublisher = eventPublisher;
    this.assembler = assembler;
    this.clock = clock;
  }

  /** The match row is locked in all three, so each answer sees what the one before it did. */
  @Transactional
  public MatchDetails dispute(Long callerId, Long matchId, DisputeReport report) {
    Match match = access.findForUpdate(callerId, matchId);
    Dispute dispute = disputes.save(match.dispute(callerId, report, clock.instant()));
    if (dispute.isResolved()) {
      eventPublisher.voided(match, callerId);
    } else {
      eventPublisher.disputed(match, callerId);
    }
    return assembler.assemble(match, callerId);
  }

  @Transactional
  public MatchDetails accept(Long callerId, Long matchId) {
    Match match = access.findForUpdate(callerId, matchId);
    Dispute dispute = disputeOf(match, "accept a proposal for");
    match.acceptDispute(dispute, callerId, clock.instant());
    confirmedPublisher.publish(match);
    eventPublisher.disputeAccepted(match, callerId);
    return assembler.assemble(match, callerId);
  }

  @Transactional
  public MatchDetails reject(Long callerId, Long matchId) {
    Match match = access.findForUpdate(callerId, matchId);
    Dispute dispute = disputeOf(match, "reject a proposal for");
    match.rejectDispute(dispute, callerId, clock.instant());
    eventPublisher.voided(match, callerId);
    return assembler.assemble(match, callerId);
  }

  // A match that was never disputed has none; it is refused like any other wrong-state action.
  private Dispute disputeOf(Match match, String action) {
    return disputes
        .findByMatchId(match.getId())
        .orElseThrow(() -> new IllegalMatchTransitionException(action, match.getStatus()));
  }
}
