package bg.deuce.tournament.domain;

/** One line of a round-robin table. */
public record Standing(
    int position,
    Long userId,
    int played,
    int wins,
    int losses,
    int setsWon,
    int setsLost,
    int gamesWon,
    int gamesLost) {}
