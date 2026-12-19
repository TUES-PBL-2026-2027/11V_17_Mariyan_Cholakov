package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** The player has not filled in a profile yet. */
public class ProfileNotFoundException extends DomainException {

  public ProfileNotFoundException() {
    super("This player has no profile yet", HttpStatus.NOT_FOUND);
  }
}
