package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A valid token whose user no longer exists, for example after the account was deleted. */
public class UnknownTokenUserException extends DomainException {

  public UnknownTokenUserException() {
    super("The account for this token no longer exists", HttpStatus.UNAUTHORIZED);
  }
}
