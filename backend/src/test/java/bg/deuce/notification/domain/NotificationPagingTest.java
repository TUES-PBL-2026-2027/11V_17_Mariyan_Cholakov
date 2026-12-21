package bg.deuce.notification.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class NotificationPagingTest {

  @Test
  void of_nothingGiven_isTheFirstPageOfTheDefaultSize() {
    assertThat(NotificationPaging.of(null, null))
        .isEqualTo(new NotificationPaging(0, NotificationRules.DEFAULT_PAGE_SIZE));
  }

  @Test
  void of_theLimits_areAccepted() {
    assertThat(NotificationPaging.of(0, NotificationRules.MIN_PAGE_SIZE).size()).isEqualTo(1);
    assertThat(NotificationPaging.of(3, NotificationRules.MAX_PAGE_SIZE).size()).isEqualTo(50);
  }

  @Test
  void of_negativePage_throws() {
    assertThatThrownBy(() -> NotificationPaging.of(-1, null))
        .isInstanceOf(InvalidNotificationPageException.class);
  }

  @Test
  void of_sizeBelowTheMinimum_throws() {
    assertThatThrownBy(() -> NotificationPaging.of(null, NotificationRules.MIN_PAGE_SIZE - 1))
        .isInstanceOf(InvalidNotificationPageException.class);
  }

  @Test
  void of_sizeAboveTheMaximum_throws() {
    assertThatThrownBy(() -> NotificationPaging.of(null, NotificationRules.MAX_PAGE_SIZE + 1))
        .isInstanceOf(InvalidNotificationPageException.class);
  }
}
