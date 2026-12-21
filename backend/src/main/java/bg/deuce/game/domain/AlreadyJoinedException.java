package bg.deuce.game.domain;

import bg.deuce.common.DomainException;
import java.io.Serial;
import org.springframework.http.HttpStatus;

/** Joining a game the player is already in. */
public class AlreadyJoinedException extends DomainException {

  @Serial private static final long serialVersionUID = 1L;

  public AlreadyJoinedException() {
    super("You have already joined this game", HttpStatus.CONFLICT);
  }
}
