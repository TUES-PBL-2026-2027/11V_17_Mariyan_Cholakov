package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Deliberately vague: it never says which check the token failed. */
public class InvalidGoogleTokenException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  private static final String MESSAGE = "Invalid Google sign-in token";

  public InvalidGoogleTokenException() {
    super(MESSAGE, HttpStatus.UNAUTHORIZED);
  }

  public InvalidGoogleTokenException(Throwable cause) {
    super(MESSAGE, HttpStatus.UNAUTHORIZED, cause);
  }
}
