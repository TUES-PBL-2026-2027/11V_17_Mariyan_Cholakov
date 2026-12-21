package bg.deuce.reliability.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class DepartureTest {

  private static final Instant START = Instant.parse("2027-01-10T18:00:00Z");

  @Test
  void isLateCancel_23HoursBefore_isLate() {
    assertThat(departure(Duration.ofHours(23), true).isLateCancel()).isTrue();
  }

  @Test
  void isLateCancel_aSecondUnder24Hours_isLate() {
    Duration justInside = ReliabilityRules.LATE_CANCEL_WINDOW.minusSeconds(1);

    assertThat(departure(justInside, true).isLateCancel()).isTrue();
  }

  @Test
  void isLateCancel_exactly24Hours_isNotLate() {
    assertThat(departure(ReliabilityRules.LATE_CANCEL_WINDOW, true).isLateCancel()).isFalse();
  }

  @Test
  void isLateCancel_25HoursBefore_isNotLate() {
    assertThat(departure(Duration.ofHours(25), true).isLateCancel()).isFalse();
  }

  @Test
  void isLateCancel_nobodyWaiting_isNeverLate() {
    assertThat(departure(Duration.ofMinutes(5), false).isLateCancel()).isFalse();
  }

  private static Departure departure(Duration beforeStart, boolean othersWaiting) {
    return new Departure(1L, 2L, START, START.minus(beforeStart), othersWaiting);
  }
}
