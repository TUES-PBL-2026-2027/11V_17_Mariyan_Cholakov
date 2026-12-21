package bg.deuce.reliability.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A player is reported once per game, however many others saw them not turn up. */
public class NoShowAlreadyReportedException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NoShowAlreadyReportedException() {
    super("This player was already reported for this game", HttpStatus.CONFLICT);
  }
}
