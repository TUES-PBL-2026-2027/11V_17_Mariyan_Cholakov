package bg.deuce.tournament.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Only the two players of a match enter its score. */
public class NotTournamentPlayerException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NotTournamentPlayerException() {
    super("Only a player of this match can enter its score", HttpStatus.FORBIDDEN);
  }
}
