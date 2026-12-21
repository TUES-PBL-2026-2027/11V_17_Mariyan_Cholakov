package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** The member named in the URL is not in the group. */
public class MemberNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public MemberNotFoundException() {
    super("This user is not a member of the group", HttpStatus.NOT_FOUND);
  }
}
