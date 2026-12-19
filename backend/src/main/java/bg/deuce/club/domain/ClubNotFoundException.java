package bg.deuce.club.domain;

import bg.deuce.common.DomainException;
import org.springframework.http.HttpStatus;

/** A club id that does not exist. It is 400 because the id comes from the request body. */
public class ClubNotFoundException extends DomainException {

  public ClubNotFoundException(Long id) {
    super("Club " + id + " does not exist", HttpStatus.BAD_REQUEST);
  }
}
