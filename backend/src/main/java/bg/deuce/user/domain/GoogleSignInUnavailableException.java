package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Google sign-in cannot work right now. Not the user's fault, so it is a 503 and not a 401. */
public class GoogleSignInUnavailableException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  private GoogleSignInUnavailableException(String message, Throwable cause) {
    super(message, HttpStatus.SERVICE_UNAVAILABLE, cause);
  }

  public static GoogleSignInUnavailableException notConfigured() {
    return new GoogleSignInUnavailableException(
        "Google sign-in is not configured on this server", null);
  }

  public static GoogleSignInUnavailableException keysUnreachable(Throwable cause) {
    return new GoogleSignInUnavailableException(
        "Google sign-in is temporarily unavailable, please try again later", cause);
  }
}
