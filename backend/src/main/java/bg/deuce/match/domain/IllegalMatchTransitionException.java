package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** An action the match's current status does not allow, such as confirming it twice. */
public class IllegalMatchTransitionException extends DomainException {

  public IllegalMatchTransitionException(String action, MatchStatus status) {
    super("Cannot %s a match that is %s".formatted(action, status), HttpStatus.CONFLICT);
  }

  public IllegalMatchTransitionException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
