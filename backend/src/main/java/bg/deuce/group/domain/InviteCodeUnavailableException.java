package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Every invite code tried was already taken, which should practically never happen. */
public class InviteCodeUnavailableException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InviteCodeUnavailableException() {
    super("Could not create a free invite code; try again", HttpStatus.SERVICE_UNAVAILABLE);
  }
}
