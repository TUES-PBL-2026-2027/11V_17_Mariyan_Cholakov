package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Every invite code tried was already taken, which should practically never happen. */
public class InviteCodeUnavailableException extends DomainException {

  public InviteCodeUnavailableException() {
    super("Could not create a free invite code; try again", HttpStatus.SERVICE_UNAVAILABLE);
  }
}
