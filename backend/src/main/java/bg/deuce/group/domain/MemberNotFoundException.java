package bg.deuce.group.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** The member named in the URL is not in the group. */
public class MemberNotFoundException extends DomainException {

  public MemberNotFoundException() {
    super("This user is not a member of the group", HttpStatus.NOT_FOUND);
  }
}
