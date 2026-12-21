package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A match whose players, source or time break a rule. */
public class InvalidMatchException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidMatchException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
