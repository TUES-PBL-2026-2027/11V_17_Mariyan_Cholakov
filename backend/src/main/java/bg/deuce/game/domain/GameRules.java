package bg.deuce.game.domain;

import bg.deuce.rating.domain.Ntrp;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** When a game may be played and which levels it may ask for. */
public final class GameRules {

  public static final Duration MAX_ADVANCE = Duration.ofDays(30);
  public static final Duration MAX_DURATION = Duration.ofHours(1);

  private GameRules() {}

  /**
   * Returns the game in the form it is stored in, or throws if it breaks a rule. Times are cut to
   * the microseconds the database keeps, so what is checked here is exactly what is saved.
   */
  public static NewGame check(NewGame game, Instant now) {
    Instant startsAt = game.startsAt().truncatedTo(ChronoUnit.MICROS);
    Instant endsAt = game.endsAt().truncatedTo(ChronoUnit.MICROS);
    requireValidSchedule(startsAt, endsAt, now);
    BigDecimal levelMin = Ntrp.validate(game.levelMin());
    BigDecimal levelMax = Ntrp.validate(game.levelMax());
    if (levelMin.compareTo(levelMax) > 0) {
      throw new InvalidGameException("The lowest level cannot be above the highest");
    }
    return new NewGame(
        game.clubId(),
        game.groupId(),
        game.format(),
        startsAt,
        endsAt,
        levelMin,
        levelMax,
        game.courtBooked(),
        game.note());
  }

  private static void requireValidSchedule(Instant startsAt, Instant endsAt, Instant now) {
    if (!startsAt.isAfter(now)) {
      throw new InvalidGameException("A game must start in the future");
    }
    if (startsAt.isAfter(now.plus(MAX_ADVANCE))) {
      throw new InvalidGameException("A game can be posted at most 30 days ahead");
    }
    if (!endsAt.isAfter(startsAt)) {
      throw new InvalidGameException("A game must end after it starts");
    }
    if (endsAt.isAfter(startsAt.plus(MAX_DURATION))) {
      throw new InvalidGameException("A game cannot be longer than an hour");
    }
  }
}
