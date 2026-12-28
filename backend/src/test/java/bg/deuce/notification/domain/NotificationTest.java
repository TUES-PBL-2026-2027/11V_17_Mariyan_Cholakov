package bg.deuce.notification.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.ScoreDisputedEvent;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class NotificationTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00.123456789Z");

  @Test
  void markRead_unread_setsTheTimeToMicroseconds() {
    Notification notification = Notification.matchVoided(1L, 5L);

    notification.markRead(NOW);

    assertThat(notification.getReadAt()).isEqualTo(Instant.parse("2026-12-20T10:00:00.123456Z"));
  }

  @Test
  void markRead_whenAlreadyRead_keepsTheFirstTime() {
    Notification notification = Notification.matchVoided(1L, 5L);
    notification.markRead(NOW);

    notification.markRead(NOW.plus(Duration.ofHours(1)));

    assertThat(notification.getReadAt()).isEqualTo(Instant.parse("2026-12-20T10:00:00.123456Z"));
  }

  @Test
  void newNotification_isUnread() {
    assertThat(Notification.scoreToConfirm(1L, 5L, 3L).getReadAt()).isNull();
  }

  @Test
  void playerJoined_carriesTheGameAndTheJoiner() {
    Notification notification = Notification.playerJoined(1L, 7L, 2L);

    assertThat(notification.getUserId()).isEqualTo(1L);
    assertThat(notification.getKind()).isEqualTo(NotificationKind.PLAYER_JOINED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("gameId", 7L, "joinerId", 2L));
  }

  @Test
  void scoreToConfirm_carriesTheMatch() {
    Notification notification = Notification.scoreToConfirm(1L, 5L, 3L);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.SCORE_TO_CONFIRM);
    assertThat(notification.getPayload()).isEqualTo(Map.of("matchId", 5L, "enteredById", 3L));
  }

  @Test
  void scoreDisputed_carriesTheMatchAndNamesTheDisputer() {
    var disputed = new ScoreDisputedEvent(5L, 8L, List.of(1L));
    Notification notification = Notification.scoreDisputed(1L, disputed);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.SCORE_DISPUTED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("matchId", 5L, "disputedById", 8L));
    assertThat(notification.actorId()).contains(8L);
  }

  @Test
  void disputeSettled_carriesTheMatchAndWhoAccepted() {
    var settled = new DisputeSettledEvent(5L, 8L, List.of(1L, 2L));
    Notification notification = Notification.disputeSettled(1L, settled);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.DISPUTE_SETTLED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("matchId", 5L, "settledById", 8L));
  }

  @Test
  void disputeSettled_byNobody_hasNoActor() {
    var settled = new DisputeSettledEvent(5L, null, List.of(1L));
    Notification notification = Notification.disputeSettled(1L, settled);

    assertThat(notification.getPayload()).isEqualTo(Map.of("matchId", 5L));
    assertThat(notification.actorId()).isEmpty();
  }

  @Test
  void matchVoided_carriesTheMatch() {
    Notification notification = Notification.matchVoided(1L, 5L);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.MATCH_VOIDED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("matchId", 5L));
  }

  @Test
  void playerLeft_namesTheLeaverAsActor() {
    Notification notification = Notification.playerLeft(1L, 7L, 2L);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.PLAYER_LEFT);
    assertThat(notification.getPayload()).isEqualTo(Map.of("gameId", 7L, "leaverId", 2L));
    assertThat(notification.actorId()).contains(2L);
  }

  @Test
  void gameCancelled_namesWhoeverCancelledAsActor() {
    Notification notification = Notification.gameCancelled(1L, 7L, 2L);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.GAME_CANCELLED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("gameId", 7L, "cancelledById", 2L));
    assertThat(notification.actorId()).contains(2L);
  }

  @Test
  void groupGameCancelled_hasNoActor() {
    Notification notification = Notification.groupGameCancelled(1L, 7L);

    assertThat(notification.getKind()).isEqualTo(NotificationKind.GAME_CANCELLED);
    assertThat(notification.getPayload()).isEqualTo(Map.of("gameId", 7L));
    assertThat(notification.actorId()).isEmpty();
  }

  @Test
  void actorId_ofEachKind_isTheIdThatKindCarries() {
    var settled = new DisputeSettledEvent(5L, 8L, List.of(1L));

    assertThat(Notification.playerJoined(1L, 7L, 2L).actorId()).contains(2L);
    assertThat(Notification.scoreToConfirm(1L, 5L, 3L).actorId()).contains(3L);
    assertThat(Notification.disputeSettled(1L, settled).actorId()).contains(8L);
    assertThat(Notification.matchVoided(1L, 5L).actorId()).isEmpty();
  }

  @Test
  void getPayload_cannotBeChangedByTheCaller() {
    Map<String, Object> payload = Notification.matchVoided(1L, 5L).getPayload();

    assertThatThrownBy(() -> payload.put("matchId", 6L))
        .isInstanceOf(UnsupportedOperationException.class);
  }
}
