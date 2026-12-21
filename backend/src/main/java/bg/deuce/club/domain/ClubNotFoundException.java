package bg.deuce.club.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A club id that does not exist. It is 400 because the id comes from the request body. */
public class ClubNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public ClubNotFoundException(Long id) {
    super("Club " + id + " does not exist", HttpStatus.BAD_REQUEST);
  }
}
