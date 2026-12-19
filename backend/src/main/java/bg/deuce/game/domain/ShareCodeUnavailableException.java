package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Every share code tried was already taken, which should practically never happen. */
public class ShareCodeUnavailableException extends DomainException {

  public ShareCodeUnavailableException() {
    super("Could not create a free share code; try again", HttpStatus.SERVICE_UNAVAILABLE);
  }
}
