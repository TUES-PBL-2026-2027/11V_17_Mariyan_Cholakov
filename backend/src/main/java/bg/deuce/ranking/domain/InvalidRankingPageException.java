package bg.deuce.ranking.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A page number or size outside what {@link RankingRules} accepts. */
public class InvalidRankingPageException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public InvalidRankingPageException(String message) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
