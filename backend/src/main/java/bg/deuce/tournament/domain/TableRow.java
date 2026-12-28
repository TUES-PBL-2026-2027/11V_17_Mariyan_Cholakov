package bg.deuce.tournament.domain;

/** A line of the table with the player's name. */
public record TableRow(
    int position,
    Long userId,
    String displayName,
    int seed,
    int played,
    int wins,
    int losses,
    int setsWon,
    int setsLost,
    int gamesWon,
    int gamesLost) {

  public static TableRow of(Standing line, BracketPlayer player) {
    return new TableRow(
        line.position(),
        line.userId(),
        player.displayName(),
        player.seed(),
        line.played(),
        line.wins(),
        line.losses(),
        line.setsWon(),
        line.setsLost(),
        line.gamesWon(),
        line.gamesLost());
  }
}
