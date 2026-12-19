package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A player cannot be on two courts at once. */
public class OverlappingGameException extends DomainException {

  public OverlappingGameException() {
    super("You already have a game at that time", HttpStatus.CONFLICT);
  }
}
