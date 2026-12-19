package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Also used for a group's game the caller may not see, so its existence is not revealed. */
public class GameNotFoundException extends DomainException {

  public GameNotFoundException() {
    super("This game does not exist", HttpStatus.NOT_FOUND);
  }
}
