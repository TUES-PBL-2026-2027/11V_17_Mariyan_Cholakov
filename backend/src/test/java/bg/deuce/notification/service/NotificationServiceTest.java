package bg.deuce.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.domain.NotificationNotFoundException;
import bg.deuce.notification.domain.NotificationView;
import bg.deuce.notification.repository.NotificationRepository;
import bg.deuce.user.service.UserService;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class NotificationServiceTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  private final NotificationRepository notifications = mock(NotificationRepository.class);
  private final UserService userService = mock(UserService.class);
  private final NotificationService service =
      new NotificationService(notifications, userService, Clock.fixed(NOW, ZoneOffset.UTC));

  @Test
  void markRead_ownNotification_marksItReadAtTheClockTime() {
    when(notifications.findByIdAndUserId(9L, 1L))
        .thenReturn(Optional.of(Notification.matchVoided(1L, 5L)));

    NotificationView view = service.markRead(1L, 9L);

    assertThat(view.readAt()).isEqualTo(NOW);
  }

  @Test
  void markRead_notFoundForTheCaller_throws() {
    when(notifications.findByIdAndUserId(9L, 2L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.markRead(2L, 9L))
        .isInstanceOf(NotificationNotFoundException.class);
  }

  @Test
  void markAllRead_updatesTheCallersRowsAtTheClockTime() {
    service.markAllRead(1L);

    verify(notifications).markAllRead(1L, NOW);
  }
}
