package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Also used for a group's game the caller may not see, so its existence is not revealed. */
public class GameNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public GameNotFoundException() {
    super("This game does not exist", HttpStatus.NOT_FOUND);
  }
}
