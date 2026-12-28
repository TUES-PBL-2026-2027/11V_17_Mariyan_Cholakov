package bg.deuce.tournament.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The tournament or its match is not in a state that allows this. */
public class TournamentStateException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public TournamentStateException(String message) {
    super(message, HttpStatus.CONFLICT);
  }
}
