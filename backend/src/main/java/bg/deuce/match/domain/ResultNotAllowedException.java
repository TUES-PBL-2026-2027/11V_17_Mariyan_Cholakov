package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** The game is in a state where no result can be entered for it. */
public class ResultNotAllowedException extends DomainException {

  public ResultNotAllowedException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
