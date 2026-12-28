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

  // Nobody vouches for their own score, organiser or not.
  @Override
  public void confirmByOrganiser(Match match, Long userId, Instant now) {
    if (userId.equals(match.getEnteredBy())) {
      throw new CannotAnswerScoreException();
    }
    match.markConfirmed(userId, now);
  }

  /* With another score proposed, the other side is asked. With none there is nothing to ask. */
  @Override
  public void dispute(Match match, Dispute dispute, Instant now) {
    requireCanAnswer(match, dispute.getRaisedBy());
    if (dispute.proposal().isPresent()) {
      match.markDisputed(now.plus(MatchRules.AUTO_CONFIRM_AFTER));
      return;
    }
    match.markVoided();
    dispute.resolve(DisputeResolution.VOIDED, null, now);
  }

  @Override
  public void autoConfirm(Match match, Dispute dispute, Instant now) {
    match.requireDue(now);
    match.markConfirmed(null, now);
  }

  private static void requireCanAnswer(Match match, Long userId) {
    if (!match.isOnAnsweringSide(userId)) {
      throw new CannotAnswerScoreException();
    }
  }
}
