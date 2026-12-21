package bg.deuce.notification.domain;

/** The paging limits of the notification list. */
public final class NotificationRules {

  public static final int DEFAULT_PAGE_SIZE = 20;
  public static final int MIN_PAGE_SIZE = 1;
  public static final int MAX_PAGE_SIZE = 50;

  private NotificationRules() {}
}
