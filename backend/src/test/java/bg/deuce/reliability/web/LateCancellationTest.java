package bg.deuce.reliability.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class LateCancellationTest extends ReliabilityTestBase {

  @Test
  void leave_23HoursBeforeTheStart_costsTenPointsAndRecordsAnEvent() {
    long game = game(ivan, Duration.ofHours(23), maria);

    assertThat(leave(maria, game)).hasStatusOk();

    assertThat(reliabilityOf(maria)).isEqualTo(90);
    assertThat(eventKindsOf(maria)).containsExactly("LATE_CANCEL");
    assertThat(reportedByOf(maria, game)).isNull();
    assertThat(reliabilityOf(ivan)).isEqualTo(100);
  }

  @Test
  void leave_25HoursBeforeTheStart_costsNothing() {
    long game = game(ivan, Duration.ofHours(25), maria);

    assertThat(leave(maria, game)).hasStatusOk();

    assertThat(reliabilityOf(maria)).isEqualTo(100);
    assertThat(eventKindsOf(maria)).isEmpty();
  }

  @Test
  void leave_leavingAndComingBackAndLeavingAgainLate_isPenalisedOnce() {
    long game = game(ivan, Duration.ofHours(23), maria);
    leave(maria, game);
    join(maria, game);

    assertThat(leave(maria, game)).hasStatusOk();

    assertThat(reliabilityOf(maria)).isEqualTo(90);
    assertThat(eventKindsOf(maria)).containsExactly("LATE_CANCEL");
  }

  @Test
  void leave_refused_costsNothing() {
    long game = game(ivan, Duration.ofHours(23));

    assertThat(leave(maria, game)).hasStatus(409);
    assertThat(leave(ivan, game)).hasStatus(409);

    assertThat(reliabilityOf(maria)).isEqualTo(100);
    assertThat(reliabilityOf(ivan)).isEqualTo(100);
  }

  @Test
  void cancel_lateWithAPlayerIn_costsTheAuthorOnly() {
    long game = game(ivan, Duration.ofHours(23), maria);

    assertThat(cancel(ivan, game)).hasStatusOk();

    assertThat(reliabilityOf(ivan)).isEqualTo(90);
    assertThat(eventKindsOf(ivan)).containsExactly("LATE_CANCEL");
    assertThat(reliabilityOf(maria)).isEqualTo(100);
    assertThat(eventKindsOf(maria)).isEmpty();
  }

  @Test
  void cancel_lateAnEmptyGame_costsNothing() {
    long game = game(ivan, Duration.ofHours(23));

    assertThat(cancel(ivan, game)).hasStatusOk();

    assertThat(reliabilityOf(ivan)).isEqualTo(100);
    assertThat(eventKindsOf(ivan)).isEmpty();
  }

  @Test
  void cancel_lateAfterTheOnlyOtherPlayerLeft_costsNothing() {
    long game = game(ivan, Duration.ofHours(30), maria);
    leave(maria, game);
    moveStart(game, Instant.now().plus(Duration.ofHours(23)));

    assertThat(cancel(ivan, game)).hasStatusOk();

    assertThat(reliabilityOf(ivan)).isEqualTo(100);
  }

  @Test
  void cancel_25HoursBeforeWithAPlayerIn_costsNothing() {
    long game = game(ivan, Duration.ofHours(25), maria);

    assertThat(cancel(ivan, game)).hasStatusOk();

    assertThat(reliabilityOf(ivan)).isEqualTo(100);
    assertThat(eventKindsOf(ivan)).isEmpty();
  }

  @Test
  void leave_lateWithTheScoreAtTheFloor_staysAtZero() {
    setReliability(maria, 5);
    long game = game(ivan, Duration.ofHours(23), maria);

    assertThat(leave(maria, game)).hasStatusOk();

    assertThat(reliabilityOf(maria)).isZero();
  }

  private Long reportedByOf(String token, long game) {
    return jdbc.queryForObject(
        "SELECT reported_by FROM reliability_events WHERE user_id = ? AND game_post_id = ?",
        Long.class,
        userId(token),
        game);
  }
}
