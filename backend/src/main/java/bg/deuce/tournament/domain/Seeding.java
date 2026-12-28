package bg.deuce.tournament.domain;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

/** Numbers the entrants from the highest rating down; equal ratings by who entered first. */
public final class Seeding {

  private Seeding() {}

  /**
   * Gives every entry its seed and returns the user ids, best first. The entries come in the order
   * people entered, which a stable sort keeps among equals.
   */
  public static List<Long> apply(
      List<TournamentEntry> inEntryOrder, Function<TournamentEntry, BigDecimal> ratingOf) {
    List<TournamentEntry> ordered =
        inEntryOrder.stream()
            .sorted(Comparator.comparing(ratingOf, Comparator.reverseOrder()))
            .toList();
    for (int index = 0; index < ordered.size(); index++) {
      ordered.get(index).seed(index + 1);
    }
    return ordered.stream().map(TournamentEntry::getUserId).toList();
  }
}
