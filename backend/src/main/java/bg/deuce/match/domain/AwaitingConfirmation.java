package bg.deuce.match.domain;

import java.time.Instant;

/** The score is entered and the other side has not answered yet. */
final class AwaitingConfirmation implements MatchState {

  @Override
  public boolean awaitsAnswer() {
    return true;
  }

  @Override
  public void confirm(Match match, Long userId, Instant now) {
    requireCanAnswer(match, userId);
    match.markConfirmed(userId, now);
  }

  @Override
  public void dispute(Match match, Long userId, Instant now) {
    requireCanAnswer(match, userId);
    match.markDisputed();
  }

  @Override
  public void autoConfirm(Match match, Instant now) {
    if (now.isBefore(match.getConfirmDeadline())) {
      throw new IllegalMatchTransitionException(
          "Cannot auto-confirm a match that is not past its confirmation deadline yet");
    }
    match.markConfirmed(null, now);
  }

  private static void requireCanAnswer(Match match, Long userId) {
    if (!match.isOnAnsweringSide(userId)) {
      throw new CannotAnswerScoreException();
    }
  }
}
