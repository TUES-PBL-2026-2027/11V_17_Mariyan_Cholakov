package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A set or a match score that tennis does not allow. */
public class InvalidScoreException extends DomainException {

  public InvalidScoreException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
