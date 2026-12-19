package bg.deuce.game.service;

import bg.deuce.game.domain.GameNotFoundException;
import bg.deuce.game.domain.ShareCardRow;
import bg.deuce.game.repository.ShareCardRepository;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads the preview card behind a game's share link. */
@Service
public class ShareCardService {

  // Anything else cannot be a stored code, and some of it (a NUL character) PostgreSQL refuses.
  private static final Pattern POSSIBLE_CODE = Pattern.compile("[A-Za-z0-9]{1,12}");

  private final ShareCardRepository cards;

  public ShareCardService(ShareCardRepository cards) {
    this.cards = cards;
  }

  // Holding the code is the permission, so a group's game is shown too: the card names nobody.
  @Transactional(readOnly = true)
  public ShareCardRow get(String shareCode) {
    if (!POSSIBLE_CODE.matcher(shareCode).matches()) {
      throw new GameNotFoundException();
    }
    return cards.findByShareCode(shareCode).orElseThrow(GameNotFoundException::new);
  }
}
