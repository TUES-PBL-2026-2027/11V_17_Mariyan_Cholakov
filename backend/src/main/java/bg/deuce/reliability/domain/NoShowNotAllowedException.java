package bg.deuce.reliability.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/**
 * The game's state does not allow a no-show report: not started, too long ago, cancelled or played.
 */
public class NoShowNotAllowedException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NoShowNotAllowedException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
