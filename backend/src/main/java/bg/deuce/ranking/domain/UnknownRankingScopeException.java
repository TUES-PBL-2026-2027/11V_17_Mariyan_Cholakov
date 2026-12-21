package bg.deuce.ranking.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A {@code scope} that no leaderboard answers to. */
public class UnknownRankingScopeException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public UnknownRankingScopeException(String scope) {
    super("There is no ranking scope: " + scope, HttpStatus.BAD_REQUEST);
  }
}
