package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** Also used for a group the caller is not in, so its existence is not revealed. */
public class GroupNotFoundException extends DomainException {

  public GroupNotFoundException() {
    super("This group does not exist", HttpStatus.NOT_FOUND);
  }
}
