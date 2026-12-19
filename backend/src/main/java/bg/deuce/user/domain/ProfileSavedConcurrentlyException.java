package bg.deuce.user.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Two first saves of the same profile arrived together, for example a double-clicked button. */
public class ProfileSavedConcurrentlyException extends DomainException {

  public ProfileSavedConcurrentlyException() {
    super("The profile was just created by another request; try again", HttpStatus.CONFLICT);
  }
}
