package bg.deuce.notification.service;

import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.domain.NotificationNotFoundException;
import bg.deuce.notification.domain.NotificationPage;
import bg.deuce.notification.domain.NotificationPaging;
import bg.deuce.notification.domain.NotificationView;
import bg.deuce.notification.repository.NotificationRepository;
import java.time.Clock;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading a player's own notifications and marking them read. */
@Service
public class NotificationService {

  private final NotificationRepository notifications;
  private final Clock clock;

  public NotificationService(NotificationRepository notifications, Clock clock) {
    this.notifications = notifications;
    this.clock = clock;
  }

  /** Newest first. */
  @Transactional(readOnly = true)
  public NotificationPage listOf(Long userId, NotificationPaging paging) {
    Slice<Notification> slice =
        notifications.findByUserIdOrderByCreatedAtDescIdDesc(
            userId, PageRequest.of(paging.page(), paging.size()));
    return new NotificationPage(
        slice.getContent().stream().map(NotificationView::of).toList(),
        paging.page(),
        paging.size(),
        slice.hasNext(),
        notifications.countByUserIdAndReadAtIsNull(userId));
  }

  /** Someone else's notification is "not found", like a missing one. */
  @Transactional
  public NotificationView markRead(Long userId, Long notificationId) {
    Notification notification =
        notifications
            .findByIdAndUserId(notificationId, userId)
            .orElseThrow(NotificationNotFoundException::new);
    notification.markRead(clock.instant());
    return NotificationView.of(notification);
  }

  @Transactional
  public void markAllRead(Long userId) {
    notifications.markAllRead(userId, clock.instant());
  }
}
