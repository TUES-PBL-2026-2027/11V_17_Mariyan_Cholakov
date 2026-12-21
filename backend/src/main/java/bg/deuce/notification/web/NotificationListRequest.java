package bg.deuce.notification.web;

import bg.deuce.notification.domain.NotificationPaging;

/** The query string of the notification list. Both are optional; a bad one is a 400. */
public record NotificationListRequest(Integer page, Integer size) {

  NotificationPaging toPaging() {
    return NotificationPaging.of(page, size);
  }
}
