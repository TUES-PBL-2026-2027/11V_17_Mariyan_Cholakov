package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The action would leave the group without an admin. */
public class LastAdminException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public LastAdminException() {
    super("A group must keep at least one admin", HttpStatus.CONFLICT);
  }
}
