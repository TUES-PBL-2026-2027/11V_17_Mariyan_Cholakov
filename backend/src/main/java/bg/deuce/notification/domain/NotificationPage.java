package bg.deuce.notification.domain;

import java.util.List;

/** One page of a player's notifications, counted from 0. {@code unreadCount} is for the bell. */
public record NotificationPage(
    List<NotificationView> items, int page, int size, boolean hasNext, long unreadCount) {}
