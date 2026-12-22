package bg.deuce.game.domain;

/**
 * Whether a game can still be joined. Whether it was played shows in its match, not here; the
 * database also accepts PLAYED, which nothing writes.
 */
public enum GameStatus {
  OPEN,
  FULL,
  CANCELLED
}
