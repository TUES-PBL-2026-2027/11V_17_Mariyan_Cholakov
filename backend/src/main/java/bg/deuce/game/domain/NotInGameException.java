package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Leaving a game the player is not in. */
public class NotInGameException extends DomainException {

  public NotInGameException() {
    super("You are not in this game", HttpStatus.CONFLICT);
  }
}
