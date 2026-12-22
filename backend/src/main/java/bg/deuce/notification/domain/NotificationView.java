package bg.deuce.notification.domain;

import java.time.Instant;
import java.util.Map;

/**
 * A notification as the caller sees it. {@code readAt} is null while it is unread, and {@code
 * actorName} is null when nobody did the thing or the name is unknown.
 */
public record NotificationView(
    Long id,
    NotificationKind kind,
    Map<String, Object> payload,
    String actorName,
    Instant readAt,
    Instant createdAt) {

  /** The names are by user id and may hold more than this notification needs. */
  public static NotificationView of(Notification notification, Map<Long, String> names) {
    return new NotificationView(
        notification.getId(),
        notification.getKind(),
        notification.getPayload(),
        notification.actorId().map(names::get).orElse(null),
        notification.getReadAt(),
        notification.getCreatedAt());
  }
}
