package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Google has not confirmed that its user owns the address, so it cannot identify an account. */
public class UnverifiedGoogleEmailException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public UnverifiedGoogleEmailException() {
    super("Google has not verified this email address", HttpStatus.UNAUTHORIZED);
  }
}
