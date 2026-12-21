package bg.deuce.club.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/**
 * A district id that does not exist. It is 400, not 404: the id comes from the request body, so the
 * request itself is wrong, while the URL it was sent to is fine.
 */
public class DistrictNotFoundException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public DistrictNotFoundException(Long id) {
    super("District " + id + " does not exist", HttpStatus.BAD_REQUEST);
  }
}
