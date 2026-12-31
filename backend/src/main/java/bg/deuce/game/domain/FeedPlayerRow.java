package bg.deuce.game.domain;

import java.math.BigDecimal;

/** A player still in one of the games of a feed page. */
public record FeedPlayerRow(Long gameId, Long userId, String displayName, BigDecimal ntrp) {

  public FeedPlayer player() {
    return new FeedPlayer(userId, displayName, ntrp);
  }
}
