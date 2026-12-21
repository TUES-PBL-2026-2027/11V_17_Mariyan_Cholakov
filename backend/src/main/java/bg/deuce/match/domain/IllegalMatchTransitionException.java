package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** An action the match's current status does not allow, such as confirming it twice. */
public class IllegalMatchTransitionException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public IllegalMatchTransitionException(String action, MatchStatus status) {
    super("Cannot %s a match that is %s".formatted(action, status), HttpStatus.CONFLICT);
  }

  public IllegalMatchTransitionException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
