package bg.deuce.game.domain;

/** Singles or doubles, which decides how many players a game takes. */
public enum GameFormat {
  SINGLES(2),
  DOUBLES(4);

  private final int capacity;

  GameFormat(int capacity) {
    this.capacity = capacity;
  }

  public int capacity() {
    return capacity;
  }

  public int freeSpots(int players) {
    return Math.max(capacity - players, 0);
  }
}
