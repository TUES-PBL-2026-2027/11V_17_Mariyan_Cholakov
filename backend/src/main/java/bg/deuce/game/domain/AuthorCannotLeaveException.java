package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A game never stays up without the player who posted it. */
public class AuthorCannotLeaveException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public AuthorCannotLeaveException() {
    super("The author cannot leave a game; cancel it instead", HttpStatus.CONFLICT);
  }
}
