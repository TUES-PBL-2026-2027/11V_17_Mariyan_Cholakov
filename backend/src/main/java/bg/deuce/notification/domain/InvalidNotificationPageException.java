package bg.deuce.notification.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A page number or size outside what {@link NotificationRules} accepts. */
public class InvalidNotificationPageException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidNotificationPageException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
