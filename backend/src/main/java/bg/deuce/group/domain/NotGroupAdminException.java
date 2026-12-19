package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A plain member tried an action reserved for admins. */
public class NotGroupAdminException extends DomainException {

  public NotGroupAdminException() {
    super("Only a group admin can do this", HttpStatus.FORBIDDEN);
  }
}
