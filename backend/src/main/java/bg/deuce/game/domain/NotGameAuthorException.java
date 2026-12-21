package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Someone other than the author tried to cancel a game. */
public class NotGameAuthorException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NotGameAuthorException() {
    super("Only the author can cancel a game", HttpStatus.FORBIDDEN);
  }
}
