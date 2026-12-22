package bg.deuce.game.service;

import bg.deuce.game.domain.GameNotFoundException;
import bg.deuce.game.domain.ShareCardRow;
import bg.deuce.game.domain.ShareCode;
import bg.deuce.game.repository.ShareCardRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads the preview card behind a game's share link. */
@Service
public class ShareCardService {

  private final ShareCardRepository cards;

  public ShareCardService(ShareCardRepository cards) {
    this.cards = cards;
  }

  // Holding the code is the permission, so a group's game is shown too: the card names nobody.
  @Transactional(readOnly = true)
  public ShareCardRow get(String shareCode) {
    ShareCode.requirePossible(shareCode);
    return cards.findByShareCode(shareCode).orElseThrow(GameNotFoundException::new);
  }
}
