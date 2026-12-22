package bg.deuce.common;

import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A page number or page size outside the limits. */
public class InvalidPageException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidPageException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
