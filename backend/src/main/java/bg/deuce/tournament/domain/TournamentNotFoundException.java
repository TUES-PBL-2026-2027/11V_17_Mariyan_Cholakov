package bg.deuce.tournament.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Also used for a tournament the caller may not see, so its existence is not revealed. */
public class TournamentNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public TournamentNotFoundException() {
    super("This tournament does not exist", HttpStatus.NOT_FOUND);
  }
}
