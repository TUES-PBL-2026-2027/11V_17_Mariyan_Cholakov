package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A set or a match score that tennis does not allow. */
public class InvalidScoreException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidScoreException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
