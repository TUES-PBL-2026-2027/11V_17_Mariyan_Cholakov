package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.match.domain.SetScore;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class RoundRobinTableTest {

  // The id of a player is their seed.
  private final List<TournamentMatch> matches = new ArrayList<>();
  private final Map<Long, List<SetScore>> sets = new HashMap<>();
  private final Map<Long, Integer> seeds = new HashMap<>(Map.of(1L, 1, 2L, 2, 3L, 3, 4L, 4));

  @Test
  void of_nothingPlayed_followsTheSeeds() {
    assertThat(order()).containsExactly(1L, 2L, 3L, 4L);
  }

  @Test
  void of_twoLevelOnWins_theirMatchDecidesBeforeSets() {
    // 1 and 2 both win once; 2 beat 1, though 1 has the better sets.
    played(2, 1, set(7, 5), set(5, 7), set(7, 5));
    played(1, 3, set(6, 0), set(6, 0));

    assertThat(order().subList(0, 2)).containsExactly(2L, 1L);
  }

  @Test
  void of_threeLevelOnWins_setsThenGamesThenSeedDecide() {
    seeds.remove(4L);
    played(1, 2, set(6, 4), set(4, 6), set(6, 4));
    played(2, 3, set(6, 0), set(6, 0));
    played(3, 1, set(6, 4), set(6, 4));

    // Sets: 2 is +1, 3 is 0, 1 is -1.
    assertThat(order()).containsExactly(2L, 3L, 1L);
  }

  @Test
  void of_levelOnSets_gamesDecide() {
    seeds.remove(4L);
    played(1, 2, set(7, 5), set(7, 5));
    played(2, 3, set(6, 0), set(6, 0));
    played(3, 1, set(6, 4), set(6, 4));

    assertThat(order()).containsExactly(2L, 1L, 3L);
  }

  @Test
  void of_walkover_isAWinWithoutSets() {
    walkover(4, 1);

    Standing first = new RoundRobinTable().of(draw()).getFirst();

    assertThat(first).isEqualTo(new Standing(1, 4L, 1, 1, 0, 0, 0, 0, 0));
  }

  @Test
  void of_matchTiebreak_countsAsASetAndOneGame() {
    played(1, 2, set(6, 4), set(4, 6), new SetScore(null, null, 10, 7, true));

    Standing first = new RoundRobinTable().of(draw()).getFirst();

    assertThat(first).isEqualTo(new Standing(1, 1L, 1, 1, 0, 2, 1, 11, 10));
  }

  private List<Long> order() {
    return new RoundRobinTable().of(draw()).stream().map(Standing::userId).toList();
  }

  private DecidedMatches draw() {
    return new DecidedMatches(matches, seeds, sets);
  }

  private static SetScore set(int games1, int games2) {
    return new SetScore(games1, games2, null, null, false);
  }

  private void played(long winner, long loser, SetScore... score) {
    TournamentMatch match = match(winner, loser);
    match.decide(winner);
    sets.put(match.getId(), List.of(score));
  }

  private void walkover(long winner, long loser) {
    match(winner, loser).walkOver(winner);
  }

  private TournamentMatch match(long first, long second) {
    var at = new BracketPosition(1, matches.size() + 1);
    var slot = new Slot("Court 1", Instant.EPOCH, Instant.EPOCH.plusSeconds(3600));
    TournamentMatch match =
        TournamentMatch.drawn(1L, new Pairing(at, first, second, null), new Placement(slot, null));
    ReflectionTestUtils.setField(match, "id", (long) matches.size() + 1);
    matches.add(match);
    return match;
  }
}
