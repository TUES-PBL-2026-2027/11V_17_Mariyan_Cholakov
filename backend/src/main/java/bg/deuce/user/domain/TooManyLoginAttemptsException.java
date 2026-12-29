package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Says nothing about whether the email has an account. */
public class TooManyLoginAttemptsException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public TooManyLoginAttemptsException() {
    super("Too many failed sign-ins. Try again later", HttpStatus.TOO_MANY_REQUESTS);
  }
}
