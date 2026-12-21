package bg.deuce.notification.domain;

/** Which page of notifications to read, with every default filled in. */
public record NotificationPaging(int page, int size) {

  /** A null page means the first page and a null size means the default. */
  public static NotificationPaging of(Integer page, Integer size) {
    return new NotificationPaging(checkedPage(page), checkedSize(size));
  }

  private static int checkedPage(Integer requested) {
    if (requested == null) {
      return 0;
    }
    if (requested < 0) {
      throw new InvalidNotificationPageException("The page number cannot be negative");
    }
    return requested;
  }

  private static int checkedSize(Integer requested) {
    if (requested == null) {
      return NotificationRules.DEFAULT_PAGE_SIZE;
    }
    if (requested < NotificationRules.MIN_PAGE_SIZE
        || requested > NotificationRules.MAX_PAGE_SIZE) {
      throw new InvalidNotificationPageException(
          "The page size must be between "
              + NotificationRules.MIN_PAGE_SIZE
              + " and "
              + NotificationRules.MAX_PAGE_SIZE);
    }
    return requested;
  }
}
