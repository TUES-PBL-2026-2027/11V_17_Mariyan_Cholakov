package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Also used for a group the caller is not in, so its existence is not revealed. */
public class GroupNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public GroupNotFoundException() {
    super("This group does not exist", HttpStatus.NOT_FOUND);
  }
}
