package bg.deuce.tournament.domain;

import java.util.List;

/** One way of playing a tournament. */
public interface TournamentFormat {

  TournamentFormatType type();

  int minEntrants();

  int maxEntrants();

  /**
   * The matches of the draw, ordered by round and position. The entrants come best seed first, and
   * each is in exactly one match of their first round.
   */
  List<Pairing> generate(List<Long> seededEntrants);

  RoundName roundName(int round, int rounds);

  /** The table after the matches so far; null for a format without one. */
  List<Standing> standings(DecidedMatches draw);

  /** Who won; every match must be decided. */
  Long champion(DecidedMatches draw);

  default void requireSize(int entrants) {
    if (entrants < minEntrants() || entrants > maxEntrants()) {
      throw new TournamentStateException(
          "This format needs between %d and %d entrants".formatted(minEntrants(), maxEntrants()));
    }
  }
}
