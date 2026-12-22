package bg.deuce.notification.web;

import bg.deuce.common.Paging;

/** The query string of the notification list. Both are optional; a bad one is a 400. */
public record NotificationListRequest(Integer page, Integer size) {

  Paging toPaging() {
    return Paging.of(page, size);
  }
}
