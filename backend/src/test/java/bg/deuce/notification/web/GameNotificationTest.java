package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class GameNotificationTest extends NotificationTestBase {

  @Test
  void join_notifiesTheAuthorOnceAndNotTheJoiner() {
    long game = openGame(ivan);

    assertThat(join(maria, game)).hasStatusOk();

    assertThat(kindsOf(ivan)).containsExactly("PLAYER_JOINED");
    assertThat(kindsOf(maria)).isEmpty();
    assertThat(totalNotifications()).isEqualTo(1);
  }

  @Test
  void join_carriesTheGameAndTheJoinerInThePayload() {
    long game = openGame(ivan);

    join(maria, game);

    String payload =
        jdbc.queryForObject(
            "SELECT payload::text FROM notifications WHERE user_id = ?",
            String.class,
            fixture.userId(ivan));
    assertThat(payload).contains("\"gameId\": " + game);
    assertThat(payload).contains("\"joinerId\": " + fixture.userId(maria));
  }

  @Test
  void join_whenRefused_notifiesNoOne() {
    long game = openGame(ivan);
    assertThat(join(maria, game)).hasStatusOk();

    assertThat(join(maria, game)).hasStatus(409);

    assertThat(totalNotifications()).isEqualTo(1);
  }

  @Test
  void leave_tellsTheAuthorWhoLeft() {
    long game = openGame(ivan);
    join(maria, game);

    assertThat(leave(maria, game)).hasStatusOk();

    MvcTestResult list = fixture.send("GET", ivan, "/api/notifications", null);
    assertThat(list).bodyJson().extractingPath("$.items[0].kind").isEqualTo("PLAYER_LEFT");
    assertThat(list).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Maria");
  }

  @Test
  void cancel_tellsOnlyTheOthersStillIn() {
    long game = openGame(ivan);
    join(petar, game);
    leave(petar, game);
    join(maria, game);

    assertThat(cancel(ivan, game)).hasStatusOk();

    assertThat(kindsOf(maria)).containsExactly("GAME_CANCELLED");
    assertThat(kindsOf(petar)).isEmpty();
    assertThat(kindsOf(ivan)).doesNotContain("GAME_CANCELLED");
  }

  @Test
  void leaveOrCancel_whenRefused_notifiesNoOne() {
    long game = openGame(ivan);

    assertThat(leave(maria, game)).hasStatus(409);
    assertThat(cancel(maria, game)).hasStatus(403);

    assertThat(totalNotifications()).isZero();
  }

  @Test
  void deleteGroup_tellsEveryoneInUpcomingGamesAndCostsNobodyReliability() {
    // Close enough to the start that pulling out would count as late.
    Duration soon = Duration.ofHours(5);
    long cancelledBefore = openGame(petar, group, soon);
    cancel(petar, cancelledBefore);
    join(maria, openGame(ivan, group, soon));
    openGame(dana, group, soon);

    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(kindsOf(ivan)).containsExactly("PLAYER_JOINED", "GAME_CANCELLED");
    assertThat(kindsOf(maria)).containsExactly("GAME_CANCELLED");
    assertThat(kindsOf(dana)).containsExactly("GAME_CANCELLED");
    assertThat(kindsOf(petar)).isEmpty();
    assertThat(jdbc.queryForObject("SELECT count(*) FROM reliability_events", Integer.class))
        .isZero();
  }
}
