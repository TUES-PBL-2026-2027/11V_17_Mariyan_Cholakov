package bg.deuce.ranking.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A key that a ranking scope cannot use: missing, not a number, or not one it offers. */
public class InvalidRankingKeyException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidRankingKeyException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
