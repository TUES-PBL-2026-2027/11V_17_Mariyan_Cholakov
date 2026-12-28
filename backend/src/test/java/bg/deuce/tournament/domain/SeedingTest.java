package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class SeedingTest {

  @Test
  void apply_highestRatingFirstAndEqualOnesByWhoEnteredFirst() {
    List<TournamentEntry> entries = List.of(entry(7L), entry(3L), entry(9L), entry(1L));
    Map<Long, BigDecimal> ratings =
        Map.of(
            7L, new BigDecimal("1500.00"),
            3L, new BigDecimal("1700.00"),
            9L, new BigDecimal("1500.00"),
            1L, new BigDecimal("1400.00"));

    List<Long> seeded = Seeding.apply(entries, entry -> ratings.get(entry.getUserId()));

    assertThat(seeded).containsExactly(3L, 7L, 9L, 1L);
    assertThat(entries).extracting(TournamentEntry::getSeed).containsExactly(2, 1, 3, 4);
  }

  private static TournamentEntry entry(Long userId) {
    return TournamentEntry.of(1L, userId);
  }
}
