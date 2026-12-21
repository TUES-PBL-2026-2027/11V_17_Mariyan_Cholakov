package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A game whose times or levels break a rule. */
public class InvalidGameException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidGameException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
