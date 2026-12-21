package bg.deuce.reliability.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GameStatus;
import bg.deuce.game.domain.PlayedGame;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class NoShowReportTest {

  private static final Instant START = Instant.parse("2027-01-10T18:00:00Z");
  private static final Long REPORTER = 1L;
  private static final Long REPORTED = 2L;

  @Test
  void requireAllowed_atTheStart_passes() {
    assertAllowed(START);
  }

  @Test
  void requireAllowed_exactly48HoursAfterTheStart_passes() {
    assertAllowed(START.plus(ReliabilityRules.NO_SHOW_REPORT_WINDOW));
  }

  @Test
  void requireAllowed_aSecondBeforeTheStart_throwsConflict() {
    assertThatThrownBy(
            () -> report(REPORTED, GameStatus.FULL).requireAllowed(START.minusSeconds(1)))
        .isInstanceOf(NoShowNotAllowedException.class);
  }

  @Test
  void requireAllowed_aSecondPast48Hours_throwsConflict() {
    Instant tooLate = START.plus(ReliabilityRules.NO_SHOW_REPORT_WINDOW).plusSeconds(1);

    assertThatThrownBy(() -> report(REPORTED, GameStatus.FULL).requireAllowed(tooLate))
        .isInstanceOf(NoShowNotAllowedException.class);
  }

  @Test
  void requireAllowed_cancelledGame_throwsConflict() {
    assertThatThrownBy(() -> report(REPORTED, GameStatus.CANCELLED).requireAllowed(afterStart()))
        .isInstanceOf(NoShowNotAllowedException.class);
  }

  @Test
  void requireAllowed_reportingYourself_throwsBadRequest() {
    assertThatThrownBy(() -> report(REPORTER, GameStatus.FULL).requireAllowed(afterStart()))
        .isInstanceOf(InvalidNoShowReportException.class);
  }

  @Test
  void requireAllowed_reportedPlayerNotInTheGame_throwsBadRequest() {
    assertThatThrownBy(() -> report(99L, GameStatus.FULL).requireAllowed(afterStart()))
        .isInstanceOf(InvalidNoShowReportException.class);
  }

  private static void assertAllowed(Instant now) {
    assertThatCode(() -> report(REPORTED, GameStatus.FULL).requireAllowed(now))
        .doesNotThrowAnyException();
  }

  private static Instant afterStart() {
    return START.plus(Duration.ofHours(1));
  }

  private static NoShowReport report(Long reported, GameStatus status) {
    PlayedGame game =
        new PlayedGame(5L, null, GameFormat.SINGLES, START, status, List.of(REPORTER, REPORTED));
    return new NoShowReport(REPORTER, reported, game);
  }
}
