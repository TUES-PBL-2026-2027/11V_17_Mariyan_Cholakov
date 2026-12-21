package bg.deuce.notification.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Also used for someone else's notification, so its existence is not revealed. */
public class NotificationNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NotificationNotFoundException() {
    super("This notification does not exist", HttpStatus.NOT_FOUND);
  }
}
