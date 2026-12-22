package bg.deuce.notification.service;

import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.domain.NotificationNotFoundException;
import bg.deuce.notification.domain.NotificationPage;
import bg.deuce.notification.domain.NotificationPaging;
import bg.deuce.notification.domain.NotificationView;
import bg.deuce.notification.repository.NotificationRepository;
import bg.deuce.user.service.UserService;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading a player's own notifications and marking them read. */
@Service
public class NotificationService {

  private final NotificationRepository notifications;
  private final UserService userService;
  private final Clock clock;

  public NotificationService(
      NotificationRepository notifications, UserService userService, Clock clock) {
    this.notifications = notifications;
    this.userService = userService;
    this.clock = clock;
  }

  /** Newest first. */
  @Transactional(readOnly = true)
  public NotificationPage listOf(Long userId, NotificationPaging paging) {
    Slice<Notification> slice =
        notifications.findByUserIdOrderByCreatedAtDescIdDesc(
            userId, PageRequest.of(paging.page(), paging.size()));
    return new NotificationPage(
        viewsOf(slice.getContent()),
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
    return viewsOf(List.of(notification)).getFirst();
  }

  @Transactional
  public void markAllRead(Long userId) {
    notifications.markAllRead(userId, clock.instant());
  }

  // Names are read now, not stored, so a player who changed theirs shows the new one. One query
  // serves the whole page.
  private List<NotificationView> viewsOf(List<Notification> items) {
    Set<Long> actorIds =
        items.stream()
            .flatMap(notification -> notification.actorId().stream())
            .collect(Collectors.toSet());
    Map<Long, String> names = userService.displayNames(actorIds);
    return items.stream().map(notification -> NotificationView.of(notification, names)).toList();
  }
}
