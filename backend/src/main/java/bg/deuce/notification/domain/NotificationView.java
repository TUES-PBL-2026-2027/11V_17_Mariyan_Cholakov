package bg.deuce.notification.domain;

import java.time.Instant;
import java.util.Map;

/** A notification as the caller sees it. {@code readAt} is null while it is unread. */
public record NotificationView(
    Long id,
    NotificationKind kind,
    Map<String, Object> payload,
    Instant readAt,
    Instant createdAt) {

  public static NotificationView of(Notification notification) {
    return new NotificationView(
        notification.getId(),
        notification.getKind(),
        notification.getPayload(),
        notification.getReadAt(),
        notification.getCreatedAt());
  }
}
