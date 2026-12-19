package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Joining a group the user is already in, including two joins that arrive together. */
public class AlreadyMemberException extends DomainException {

  public AlreadyMemberException() {
    super("You are already a member of this group", HttpStatus.CONFLICT);
  }
}
