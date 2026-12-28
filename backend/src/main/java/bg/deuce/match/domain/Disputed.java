package bg.deuce.match.domain;

import java.time.Instant;

/**
 * A player proposed another score and the side opposite them has not answered yet. The players
 * settle it themselves: if they cannot agree, the match does not count.
 */
final class Disputed implements MatchState {

  @Override
  public boolean awaitsDisputeAnswer() {
    return true;
  }

  @Override
  public void acceptDispute(Match match, Dispute dispute, PlayerAnswer answer) {
    requireOpponent(match, dispute, answer.userId());
    useProposal(match, dispute, answer);
  }

  @Override
  public void rejectDispute(Match match, Dispute dispute, PlayerAnswer answer) {
    requireOpponent(match, dispute, answer.userId());
    match.markVoided();
    dispute.resolve(DisputeResolution.VOIDED, answer.userId(), answer.at());
  }

  // Silence accepts the proposal, as it accepts an unanswered score.
  @Override
  public void autoConfirm(Match match, Dispute dispute, Instant now) {
    match.requireDue(now);
    useProposal(match, dispute, new PlayerAnswer(null, now));
  }

  private static void useProposal(Match match, Dispute dispute, PlayerAnswer answer) {
    match.markResolved(dispute.requireProposal(), answer.at());
    dispute.resolve(DisputeResolution.USED_PROPOSAL, answer.userId(), answer.at());
  }

  private static void requireOpponent(Match match, Dispute dispute, Long userId) {
    if (!match.areOpponents(userId, dispute.getRaisedBy())) {
      throw new CannotAnswerDisputeException();
    }
  }
}
