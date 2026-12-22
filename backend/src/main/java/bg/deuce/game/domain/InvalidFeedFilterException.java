package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A feed filter, or the period or paging of a game list, outside what the rules accept. */
public class InvalidFeedFilterException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidFeedFilterException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
