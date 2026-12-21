package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The game is in a state where no result can be entered for it. */
public class ResultNotAllowedException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public ResultNotAllowedException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
