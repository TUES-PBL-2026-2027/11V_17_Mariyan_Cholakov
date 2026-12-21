package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The game was cancelled, has been played or has already started, so it cannot change. */
public class GameClosedException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public GameClosedException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
