package bg.deuce.match.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Someone who may not accept or reject a proposed score tried to. */
public class CannotAnswerDisputeException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public CannotAnswerDisputeException() {
    super(
        "Only a player from the other side can accept or reject the proposed score",
        HttpStatus.FORBIDDEN);
  }
}
