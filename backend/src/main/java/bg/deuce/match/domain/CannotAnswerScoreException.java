package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Someone who may not confirm or dispute a score tried to. */
public class CannotAnswerScoreException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public CannotAnswerScoreException() {
    super(
        "Only a player from the other side can confirm or dispute this score",
        HttpStatus.FORBIDDEN);
  }
}
