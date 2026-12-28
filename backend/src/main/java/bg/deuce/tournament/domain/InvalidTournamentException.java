package bg.deuce.tournament.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A value that no tournament could take. */
public class InvalidTournamentException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidTournamentException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
