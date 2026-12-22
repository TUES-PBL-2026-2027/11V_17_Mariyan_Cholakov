package bg.deuce.match.domain;

/** How many singles matches that count two players have played, and how many the first won. */
public record HeadToHeadCounts(long wins, long matches) {

  public long losses() {
    return matches - wins;
  }
}
