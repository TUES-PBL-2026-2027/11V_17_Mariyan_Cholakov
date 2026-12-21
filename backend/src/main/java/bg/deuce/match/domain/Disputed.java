package bg.deuce.match.domain;

import java.time.Instant;

/** The other side says the score is wrong, and someone has to decide. */
final class Disputed implements MatchState {

  @Override
  public void resolve(Match match, Score correctedScore, Instant now) {
    match.markResolved(correctedScore, now);
  }

  @Override
  public void voidMatch(Match match) {
    match.markVoided();
  }
}
