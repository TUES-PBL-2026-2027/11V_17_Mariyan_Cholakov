package bg.deuce.tournament.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The tournament has no such match. */
public class TournamentMatchNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public TournamentMatchNotFoundException() {
    super("This tournament has no such match", HttpStatus.NOT_FOUND);
  }
}
