package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The email already belongs to an account linked to a different Google account. */
public class GoogleAccountMismatchException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public GoogleAccountMismatchException() {
    super("This email is already linked to another Google account", HttpStatus.CONFLICT);
  }
}
