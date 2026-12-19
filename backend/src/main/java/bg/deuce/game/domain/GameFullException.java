package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Every place in the game is taken. */
public class GameFullException extends DomainException {

  public GameFullException() {
    super("This game is full", HttpStatus.CONFLICT);
  }
}
