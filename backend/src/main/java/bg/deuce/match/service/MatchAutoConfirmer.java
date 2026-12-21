package bg.deuce.match.service;

import bg.deuce.match.domain.Match;
import bg.deuce.match.repository.MatchRepository;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Confirms one match in its own transaction. A separate bean, so the proxy applies. */
@Component
public class MatchAutoConfirmer {

  private final MatchRepository matches;
  private final MatchConfirmedPublisher confirmedPublisher;

  public MatchAutoConfirmer(MatchRepository matches, MatchConfirmedPublisher confirmedPublisher) {
    this.matches = matches;
    this.confirmedPublisher = confirmedPublisher;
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
    match.autoConfirm(now);
    confirmedPublisher.publish(match);
    return true;
  }
}
