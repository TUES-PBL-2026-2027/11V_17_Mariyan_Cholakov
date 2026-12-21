package bg.deuce.game.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.rating.domain.InvalidNtrpException;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class GameRulesTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Instant START = NOW.plus(Duration.ofDays(1));
  private static final Instant END = START.plus(Duration.ofHours(1));

  @Test
  void check_validGame_returnsLevelsInTheStoredScale() {
    NewGame checked = GameRules.check(game(START, END, "3", "4.50"), NOW);

    assertThat(checked.levelMin()).isEqualTo(new BigDecimal("3.0"));
    assertThat(checked.levelMax()).isEqualTo(new BigDecimal("4.5"));
  }

  @Test
  void check_startNow_throws() {
    assertThatThrownBy(() -> GameRules.check(game(NOW, END, "3.0", "4.0"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  @Test
  void check_startInThePast_throws() {
    Instant past = NOW.minusSeconds(1);

    assertThatThrownBy(() -> GameRules.check(game(past, END, "3.0", "4.0"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  @Test
  void check_startMoreThanAYearAhead_throws() {
    Instant start = NOW.plus(GameRules.MAX_ADVANCE).plusSeconds(1);

    assertThatThrownBy(() -> GameRules.check(game(start, start.plusSeconds(60), "3.0", "4.0"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  // The last one differs from the start only below the precision the database keeps.
  @ParameterizedTest
  @ValueSource(longs = {-1_000_000_000, 0, 1})
  void check_endNotAfterStart_throws(long nanosAfterStart) {
    Instant end = START.plusNanos(nanosAfterStart);

    assertThatThrownBy(() -> GameRules.check(game(START, end, "3.0", "4.0"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  @Test
  void check_longerThanTheMaximum_throws() {
    Instant end = START.plus(GameRules.MAX_DURATION).plusSeconds(1);

    assertThatThrownBy(() -> GameRules.check(game(START, end, "3.0", "4.0"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  @ParameterizedTest
  @CsvSource({"2.0, 3.0", "3.0, 5.5", "3.3, 4.0", "3.0, 3.75", "1e-999999999, 4.0"})
  void check_levelThatIsNotAnNtrpStep_throws(String min, String max) {
    assertThatThrownBy(() -> GameRules.check(game(START, END, min, max), NOW))
        .isInstanceOf(InvalidNtrpException.class);
  }

  @Test
  void check_minAboveMax_throws() {
    assertThatThrownBy(() -> GameRules.check(game(START, END, "4.0", "3.5"), NOW))
        .isInstanceOf(InvalidGameException.class);
  }

  @ParameterizedTest
  @CsvSource({"2.5, 2.5", "5.0, 5.0", "2.5, 5.0"})
  void check_boundaryLevels_areAccepted(String min, String max) {
    NewGame checked = GameRules.check(game(START, END, min, max), NOW);

    assertThat(checked.levelMin()).isEqualByComparingTo(min);
    assertThat(checked.levelMax()).isEqualByComparingTo(max);
  }

  @ParameterizedTest
  @CsvSource({"SINGLES, 2, 1", "DOUBLES, 4, 3"})
  void format_decidesCapacityAndFreeSpots(GameFormat format, int capacity, int freeAfterAuthor) {
    assertThat(format.capacity()).isEqualTo(capacity);
    assertThat(format.freeSpots(1)).isEqualTo(freeAfterAuthor);
    assertThat(format.freeSpots(capacity)).isZero();
  }

  private static NewGame game(Instant start, Instant end, String min, String max) {
    return new NewGame(
        1L,
        null,
        GameFormat.SINGLES,
        start,
        end,
        new BigDecimal(min),
        new BigDecimal(max),
        false,
        null);
  }
}
