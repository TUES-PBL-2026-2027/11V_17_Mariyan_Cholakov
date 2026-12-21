package bg.deuce.match.domain;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GameStatus;
import bg.deuce.game.domain.PlayedGame;
import java.time.Instant;
import java.util.List;

/** When a result may be entered and who stands on which side. */
public final class ResultRules {

  private ResultRules() {}

  /**
   * Checks the game and returns the sides, the caller's first. A singles game has no partner; in
   * doubles the caller picks one of the other players.
   */
  public static MatchSides sidesOfGameResult(
      PlayedGame game, Long callerId, Long partnerId, Instant now) {
    requireResultAllowed(game, now);
    List<Long> others = game.activePlayerIds().stream().filter(id -> !id.equals(callerId)).toList();
    return game.format() == GameFormat.SINGLES
        ? singlesSides(callerId, partnerId, others)
        : doublesSides(callerId, partnerId, others);
  }

  public static MatchFormat matchFormatOf(GameFormat format) {
    return switch (format) {
      case SINGLES -> MatchFormat.SINGLES;
      case DOUBLES -> MatchFormat.DOUBLES;
    };
  }

  /**
   * Older than a year is too old to check with the players. A future time is refused by the match.
   */
  public static void requireNotTooOld(Instant playedAt, Instant now) {
    if (playedAt.isBefore(now.minus(MatchRules.PAST_RESULT_MAX_AGE))) {
      throw new InvalidMatchException("A past result can be at most a year old");
    }
  }

  private static void requireResultAllowed(PlayedGame game, Instant now) {
    if (game.status() == GameStatus.CANCELLED) {
      throw new ResultNotAllowedException("A result cannot be entered for a cancelled game");
    }
    if (game.startsAt().isAfter(now)) {
      throw new ResultNotAllowedException("A result can be entered once the game has started");
    }
    if (now.isAfter(game.startsAt().plus(MatchRules.RESULT_ENTRY_WINDOW))) {
      throw new ResultNotAllowedException("The time to enter a result for this game has passed");
    }
    if (game.activePlayerIds().size() != game.format().capacity()) {
      throw new ResultNotAllowedException("The game does not have enough players");
    }
  }

  private static MatchSides singlesSides(Long callerId, Long partnerId, List<Long> others) {
    if (partnerId != null) {
      throw new InvalidMatchException("A singles match has no partner");
    }
    return new MatchSides(List.of(callerId), others);
  }

  private static MatchSides doublesSides(Long callerId, Long partnerId, List<Long> others) {
    if (partnerId == null) {
      throw new InvalidMatchException("A doubles result needs your partner");
    }
    if (!others.contains(partnerId)) {
      throw new InvalidMatchException("Your partner must be another player of the game");
    }
    List<Long> opponents = others.stream().filter(id -> !id.equals(partnerId)).toList();
    return new MatchSides(List.of(callerId, partnerId), opponents);
  }
}
