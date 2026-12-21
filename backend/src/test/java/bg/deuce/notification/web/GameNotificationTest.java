package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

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
}
