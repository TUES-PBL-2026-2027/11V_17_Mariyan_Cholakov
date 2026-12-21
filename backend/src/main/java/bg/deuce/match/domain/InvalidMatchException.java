package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A match whose players, source or time break a rule. */
public class InvalidMatchException extends DomainException {

  public InvalidMatchException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
