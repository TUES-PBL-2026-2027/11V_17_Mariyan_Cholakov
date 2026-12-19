package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Deliberately vague: it never says whether the email or the password was wrong. */
public class InvalidCredentialsException extends DomainException {

  public InvalidCredentialsException() {
    super("Wrong email or password", HttpStatus.UNAUTHORIZED);
  }
}
