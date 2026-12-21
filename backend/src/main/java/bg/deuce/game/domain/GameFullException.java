package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Every place in the game is taken. */
public class GameFullException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public GameFullException() {
    super("This game is full", HttpStatus.CONFLICT);
  }
}
