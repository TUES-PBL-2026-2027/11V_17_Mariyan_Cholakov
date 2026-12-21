package bg.deuce.reliability.domain;

import bg.deuce.game.domain.PlayedGame;
import java.time.Instant;

/** One player saying another did not turn up to the game they were both in. */
public record NoShowReport(Long reporterId, Long reportedId, PlayedGame game) {

  /**
   * Throws unless the report may be made now. The reporter is known to be in the game already,
   * because the game is only handed out to those playing in it.
   */
  public void requireAllowed(Instant now) {
    if (reporterId.equals(reportedId)) {
      throw new InvalidNoShowReportException("You cannot report yourself");
    }
    if (!game.hasPlayer(reportedId)) {
      throw new InvalidNoShowReportException("That player is not in this game");
    }
    if (game.isCancelled()) {
      throw new NoShowNotAllowedException("This game was cancelled");
    }
    requireWithinWindow(now);
  }

  private void requireWithinWindow(Instant now) {
    if (now.isBefore(game.startsAt())) {
      throw new NoShowNotAllowedException("The game has not started yet");
    }
    if (now.isAfter(game.startsAt().plus(ReliabilityRules.NO_SHOW_REPORT_WINDOW))) {
      throw new NoShowNotAllowedException(
          "A no-show can only be reported within 48 hours of the start");
    }
  }
}
