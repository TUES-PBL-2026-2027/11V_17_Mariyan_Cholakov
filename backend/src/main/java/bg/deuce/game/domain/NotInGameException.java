package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Leaving a game the player is not in. */
public class NotInGameException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NotInGameException() {
    super("You are not in this game", HttpStatus.CONFLICT);
  }
}
