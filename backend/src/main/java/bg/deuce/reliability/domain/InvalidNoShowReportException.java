package bg.deuce.reliability.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A no-show report that cannot be true: against yourself, or against someone not in the game. */
public class InvalidNoShowReportException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidNoShowReportException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
