package bg.deuce.match.domain;

/** Singles has one player a side, doubles two. */
public enum MatchFormat {
  SINGLES(1),
  DOUBLES(2);

  private final int playersPerSide;

  MatchFormat(int playersPerSide) {
    this.playersPerSide = playersPerSide;
  }

  public int playersPerSide() {
    return playersPerSide;
  }
}
