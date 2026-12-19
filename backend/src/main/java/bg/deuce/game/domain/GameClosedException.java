package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** The game was cancelled, has been played or has already started, so it cannot change. */
public class GameClosedException extends DomainException {

  public GameClosedException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
