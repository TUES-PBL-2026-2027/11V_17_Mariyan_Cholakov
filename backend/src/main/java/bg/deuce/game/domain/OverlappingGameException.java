package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A player cannot be on two courts at once. */
public class OverlappingGameException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public OverlappingGameException() {
    super("You already have a game at that time", HttpStatus.CONFLICT);
  }
}
