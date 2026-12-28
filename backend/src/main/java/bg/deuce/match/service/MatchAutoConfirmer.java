package bg.deuce.match.service;

import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.Match;
import bg.deuce.match.repository.DisputeRepository;
import bg.deuce.match.repository.MatchRepository;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Confirms one match in its own transaction. A separate bean, so the proxy applies. */
@Component
public class MatchAutoConfirmer {

  private final MatchRepository matches;
  private final DisputeRepository disputes;
  private final MatchConfirmedPublisher confirmedPublisher;
  private final MatchEventPublisher eventPublisher;

  public MatchAutoConfirmer(
      MatchRepository matches,
      DisputeRepository disputes,
      MatchConfirmedPublisher confirmedPublisher,
      MatchEventPublisher eventPublisher) {
    this.matches = matches;
    this.disputes = disputes;
    this.confirmedPublisher = confirmedPublisher;
    this.eventPublisher = eventPublisher;
  }

  /**
   * Returns false when the match is no longer waiting or not yet due: a player answered it between
   * the read and the lock. That is an expected race, not an error.
   */
  @Transactional
  public boolean confirm(Long matchId, Instant now) {
    Optional<Match> due = matches.findDueForUpdate(matchId, now);
    if (due.isEmpty()) {
      return false;
    }
    Match match = due.get();
    Dispute dispute = disputes.findByMatchId(matchId).orElse(null);
    match.autoConfirm(dispute, now);
    confirmedPublisher.publish(match);
    if (dispute != null) {
      eventPublisher.disputeAccepted(match, null);
    }
    return true;
  }
}
