package bg.deuce.rating.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A player without a rating does not exist as far as the rating is concerned. */
public class RatingNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public RatingNotFoundException() {
    super("This player has no rating", HttpStatus.NOT_FOUND);
  }
}
