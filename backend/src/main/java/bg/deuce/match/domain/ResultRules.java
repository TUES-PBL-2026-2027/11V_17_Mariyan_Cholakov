package bg.deuce.match.domain;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.PlayedGame;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** When a result may be entered and who stands on which side. */
public final class ResultRules {

  private ResultRules() {}

  /**
   * Checks the game and returns the sides, the caller's first. A singles game has no partner; in
   * doubles the caller picks one of the other players.
   */
  public static MatchSides sidesOfGameResult(PlayedGame game, EnteringSide entering, Instant now) {
    requireResultAllowed(game, now);
    Long callerId = entering.callerId();
    List<Long> others = game.activePlayerIds().stream().filter(id -> !id.equals(callerId)).toList();
    return game.format() == GameFormat.SINGLES
        ? singlesSides(entering, others)
        : doublesSides(entering, others);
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

  /**
   * Whether the game is in a state to take a result; the rules are those of {@link
   * #sidesOfGameResult}.
   */
  public static boolean allowsResult(PlayedGame game, Instant now) {
    return refusalReason(game, now).isEmpty();
  }

  private static void requireResultAllowed(PlayedGame game, Instant now) {
    refusalReason(game, now)
        .ifPresent(reason -> {
          throw new ResultNotAllowedException(reason);
        });
  }

  // The one place that decides whether a result may be entered, for the check that throws and for
  // the yes/no answer a list shows.
  private static Optional<String> refusalReason(PlayedGame game, Instant now) {
    if (game.isCancelled()) {
      return Optional.of("A result cannot be entered for a cancelled game");
    }
    if (game.startsAt().isAfter(now)) {
      return Optional.of("A result can be entered once the game has started");
    }
    if (now.isAfter(game.startsAt().plus(MatchRules.RESULT_ENTRY_WINDOW))) {
      return Optional.of("The time to enter a result for this game has passed");
    }
    if (game.activePlayerIds().size() != game.format().capacity()) {
      return Optional.of("The game does not have enough players");
    }
    return Optional.empty();
  }

  private static MatchSides singlesSides(EnteringSide entering, List<Long> others) {
    if (entering.partnerId() != null) {
      throw new InvalidMatchException("A singles match has no partner");
    }
    return new MatchSides(List.of(entering.callerId()), others);
  }

  private static MatchSides doublesSides(EnteringSide entering, List<Long> others) {
    Long partnerId = entering.partnerId();
    if (partnerId == null) {
      throw new InvalidMatchException("A doubles result needs your partner");
    }
    if (!others.contains(partnerId)) {
      throw new InvalidMatchException("Your partner must be another player of the game");
    }
    List<Long> opponents = others.stream().filter(id -> !id.equals(partnerId)).toList();
    return new MatchSides(List.of(entering.callerId(), partnerId), opponents);
  }
}
