package bg.deuce.tournament.domain;

import bg.deuce.match.domain.MatchStatus;
import bg.deuce.match.domain.TournamentScore;
import java.time.Instant;

/** Who is looking at a bracket and when, which decides what they may do with each match. */
public record BracketViewer(Long userId, boolean canManage, boolean running, Instant now) {

  public boolean canEnterResult(TournamentMatch match) {
    return running && awaitsScore(match) && match.isPlayer(userId);
  }

  /** Confirming as the organiser; the opponent confirms on the match itself. */
  public boolean canConfirm(TournamentScore score) {
    return canManage
        && score != null
        && score.status() == MatchStatus.AWAITING_CONFIRMATION
        && !score.enteredBy().equals(userId);
  }

  public boolean canGiveWalkover(TournamentMatch match) {
    return canManage && running && awaitsScore(match);
  }

  public boolean canMove(TournamentMatch match) {
    return canManage && running && !match.isDecided();
  }

  /** Its time is now and nobody has entered a score. */
  public boolean isLive(TournamentMatch match) {
    Slot slot = match.slot();
    return !match.isDecided()
        && match.getMatchId() == null
        && !now.isBefore(slot.startsAt())
        && now.isBefore(slot.endsAt());
  }

  private static boolean awaitsScore(TournamentMatch match) {
    return match.hasBothPlayers() && !match.isDecided() && match.getMatchId() == null;
  }
}
