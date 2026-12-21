package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

public class EmailTakenException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public EmailTakenException() {
    super("An account with this email already exists", HttpStatus.CONFLICT);
  }
}
