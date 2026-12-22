package bg.deuce.game.domain;

/** A player still in a game, as the query for the players of many games returns them. */
public record GamePlayerRow(Long gameId, Long userId, String displayName) {

  public PlayerName name() {
    return new PlayerName(userId, displayName);
  }
}
