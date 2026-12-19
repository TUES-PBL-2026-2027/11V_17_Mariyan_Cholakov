package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

public class EmailTakenException extends DomainException {

  public EmailTakenException() {
    super("An account with this email already exists", HttpStatus.CONFLICT);
  }
}
