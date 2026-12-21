package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Every share code tried was already taken, which should practically never happen. */
public class ShareCodeUnavailableException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public ShareCodeUnavailableException() {
    super("Could not create a free share code; try again", HttpStatus.SERVICE_UNAVAILABLE);
  }
}
