package bg.deuce.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import bg.deuce.common.GameJoinedEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.domain.NotificationKind;
import bg.deuce.notification.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class GameNotifierTest {

  private final NotificationRepository notifications = mock(NotificationRepository.class);
  private final GameNotifier notifier = new GameNotifier(notifications);

  @Test
  void onGameJoined_notifiesTheAuthorAboutTheJoiner() {
    notifier.onGameJoined(new GameJoinedEvent(7L, 1L, 2L));

    ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
    verify(notifications).save(captor.capture());
    assertThat(captor.getValue().getUserId()).isEqualTo(1L);
    assertThat(captor.getValue().getKind()).isEqualTo(NotificationKind.PLAYER_JOINED);
    assertThat(captor.getValue().getPayload())
        .containsEntry("gameId", 7L)
        .containsEntry("joinerId", 2L);
  }
}
