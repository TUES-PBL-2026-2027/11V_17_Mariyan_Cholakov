package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Also used for a match the caller may not see, so its existence is not revealed. */
public class MatchNotFoundException extends DomainException {

  public MatchNotFoundException() {
    super("This match does not exist", HttpStatus.NOT_FOUND);
  }
}
