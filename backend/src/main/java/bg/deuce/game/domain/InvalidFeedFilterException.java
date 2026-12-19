package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A feed filter outside what {@link FeedRules} accepts. */
public class InvalidFeedFilterException extends DomainException {

  public InvalidFeedFilterException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
