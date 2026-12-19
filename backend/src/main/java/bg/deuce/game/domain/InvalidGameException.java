package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A game whose times or levels break a rule. */
public class InvalidGameException extends DomainException {

  public InvalidGameException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
