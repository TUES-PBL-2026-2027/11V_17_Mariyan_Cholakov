package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Joining a group the user is already in, including two joins that arrive together. */
public class AlreadyMemberException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public AlreadyMemberException() {
    super("You are already a member of this group", HttpStatus.CONFLICT);
  }
}
