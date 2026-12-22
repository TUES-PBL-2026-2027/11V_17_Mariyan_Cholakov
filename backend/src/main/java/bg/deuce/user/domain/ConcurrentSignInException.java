package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Two first sign-ins for one account ran at once and the other one won. */
public class ConcurrentSignInException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public ConcurrentSignInException() {
    super("Another sign-in for this account is in progress, please try again", HttpStatus.CONFLICT);
  }
}
