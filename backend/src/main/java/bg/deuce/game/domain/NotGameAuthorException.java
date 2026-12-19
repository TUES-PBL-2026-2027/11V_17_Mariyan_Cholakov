package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Someone other than the author tried to cancel a game. */
public class NotGameAuthorException extends DomainException {

  public NotGameAuthorException() {
    super("Only the author can cancel a game", HttpStatus.FORBIDDEN);
  }
}
