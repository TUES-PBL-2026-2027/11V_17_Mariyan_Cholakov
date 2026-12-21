package bg.deuce.rating.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A self-rated NTRP that is missing, out of range, or not a multiple of 0.5. */
public class InvalidNtrpException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidNtrpException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
