package bg.deuce.reliability.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class NoShowControllerTest extends ReliabilityTestBase {

  private static final long UNKNOWN_ID = 999_999L;

  @Test
  void report_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/games/1/no-shows").exchange()).hasStatus(401);
  }

  @Test
  void report_startedGame_costsTheReportedTwentyPointsAndRecordsWhoReported() {
    long game = game(ivan, Duration.ofHours(-2), maria);

    MvcTestResult response = report(ivan, game, maria);

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.kind").isEqualTo("NO_SHOW");
    assertThat(reliabilityOf(maria)).isEqualTo(80);
    assertThat(reliabilityOf(ivan)).isEqualTo(100);
    assertThat(eventKindsOf(maria)).containsExactly("NO_SHOW");
    assertThat(reportedByOf(maria, game)).isEqualTo(userId(ivan));
  }

  @Test
  void report_47HoursAfterTheStart_isStillAllowed() {
    long game = game(ivan, Duration.ofHours(-47), maria);

    assertThat(report(ivan, game, maria)).hasStatus(201);
  }

  @Test
  void report_beforeTheStart_returnsConflictAndChangesNothing() {
    long game = game(ivan, Duration.ofHours(1), maria);

    assertThat(report(ivan, game, maria)).hasStatus(409);

    assertThat(reliabilityOf(maria)).isEqualTo(100);
    assertThat(eventKindsOf(maria)).isEmpty();
  }

  @Test
  void report_49HoursAfterTheStart_returnsConflictAndChangesNothing() {
    long game = game(ivan, Duration.ofHours(-49), maria);

    assertThat(report(ivan, game, maria)).hasStatus(409);

    assertThat(reliabilityOf(maria)).isEqualTo(100);
  }

  @Test
  void report_cancelledGame_returnsConflict() {
    long game = game(ivan, Duration.ofHours(-2), maria);
    jdbc.update("UPDATE game_posts SET status = 'CANCELLED' WHERE id = ?", game);

    assertThat(report(ivan, game, maria)).hasStatus(409);
  }

  @Test
  void report_gameWithAResult_returnsConflictBecauseTheyPlayed() {
    long game = game(ivan, Duration.ofHours(-2), maria);
    enterResult(ivan, game, "null");

    assertThat(report(ivan, game, maria)).hasStatus(409);

    assertThat(reliabilityOf(maria)).isEqualTo(100);
    assertThat(eventKindsOf(maria)).isEmpty();
  }

  @Test
  void report_samePlayerTwice_returnsConflictAndChargesOnce() {
    long game = gameOf("DOUBLES", ivan, Duration.ofHours(-2), maria, petar);

    assertThat(report(ivan, game, maria)).hasStatus(201);
    assertThat(report(petar, game, maria)).hasStatus(409);

    assertThat(reliabilityOf(maria)).isEqualTo(80);
    assertThat(eventKindsOf(maria)).hasSize(1);
  }

  @Test
  void report_eachOtherInTheSameGame_chargesBoth() {
    long game = gameOf("DOUBLES", ivan, Duration.ofHours(-2), maria, petar);

    assertThat(report(ivan, game, maria)).hasStatus(201);
    assertThat(report(maria, game, ivan)).hasStatus(201);

    assertThat(reliabilityOf(maria)).isEqualTo(80);
    assertThat(reliabilityOf(ivan)).isEqualTo(80);
  }

  @Test
  void report_byAnOutsider_returnsNotFound() {
    long game = game(ivan, Duration.ofHours(-2), maria);

    assertThat(report(petar, game, maria)).hasStatus(404);

    assertThat(reliabilityOf(maria)).isEqualTo(100);
  }

  @Test
  void report_byAPlayerWhoLeft_returnsNotFound() {
    long game = gameOf("DOUBLES", ivan, Duration.ofHours(-2), maria, petar);
    jdbc.update(
        "UPDATE game_participants SET left_at = now() WHERE game_post_id = ? AND user_id = ?",
        game,
        userId(petar));

    assertThat(report(petar, game, maria)).hasStatus(404);
  }

  @Test
  void report_unknownGame_returnsNotFound() {
    assertThat(report(ivan, UNKNOWN_ID, maria)).hasStatus(404);
  }

  @Test
  void report_yourself_returnsBadRequest() {
    long game = game(ivan, Duration.ofHours(-2), maria);

    assertThat(report(ivan, game, ivan)).hasStatus(400);

    assertThat(reliabilityOf(ivan)).isEqualTo(100);
  }

  @Test
  void report_aPlayerNotInTheGame_returnsBadRequest() {
    long game = game(ivan, Duration.ofHours(-2), maria);

    assertThat(report(ivan, game, petar)).hasStatus(400);
  }

  @Test
  void report_aPlayerWhoLeft_returnsBadRequest() {
    long game = gameOf("DOUBLES", ivan, Duration.ofHours(-2), maria, petar);
    jdbc.update(
        "UPDATE game_participants SET left_at = now() WHERE game_post_id = ? AND user_id = ?",
        game,
        userId(petar));

    assertThat(report(ivan, game, petar)).hasStatus(400);
  }

  @Test
  void report_withoutAUserId_returnsBadRequest() {
    long game = game(ivan, Duration.ofHours(-2), maria);

    assertThat(send("POST", ivan, "/api/games/" + game + "/no-shows", "{}")).hasStatus(400);
  }

  @Test
  void report_scoreNeverGoesBelowZero() {
    setReliability(maria, 15);
    long first = game(ivan, Duration.ofHours(-2), maria);
    long second = game(petar, Duration.ofHours(-30), maria);

    assertThat(report(ivan, first, maria)).hasStatus(201);
    assertThat(reliabilityOf(maria)).isZero();
    assertThat(report(petar, second, maria)).hasStatus(201);

    assertThat(reliabilityOf(maria)).isZero();
    assertThat(eventKindsOf(maria)).containsExactly("NO_SHOW", "NO_SHOW");
  }

  private MvcTestResult report(String reporter, long game, String reported) {
    return send(
        "POST",
        reporter,
        "/api/games/" + game + "/no-shows",
        "{\"userId\": %d}".formatted(userId(reported)));
  }

  private Long reportedByOf(String token, long game) {
    return jdbc.queryForObject(
        "SELECT reported_by FROM reliability_events WHERE user_id = ? AND game_post_id = ?",
        Long.class,
        userId(token),
        game);
  }
}
