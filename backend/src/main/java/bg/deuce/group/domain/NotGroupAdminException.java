package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A plain member tried an action reserved for admins. */
public class NotGroupAdminException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public NotGroupAdminException() {
    super("Only a group admin can do this", HttpStatus.FORBIDDEN);
  }
}
