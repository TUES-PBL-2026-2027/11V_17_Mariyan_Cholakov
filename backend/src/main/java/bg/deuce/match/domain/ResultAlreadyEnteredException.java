package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A game has one result; the players answer it instead of entering another. */
public class ResultAlreadyEnteredException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public ResultAlreadyEnteredException() {
    super("A result was already entered for this game", HttpStatus.CONFLICT);
  }
}
