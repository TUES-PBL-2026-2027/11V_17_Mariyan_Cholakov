package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class SingleEliminationTest {

  private final SingleElimination format = new SingleElimination();

  // The id of an entrant is their seed.
  private static List<Long> seeds(int count) {
    return LongStream.rangeClosed(1, count).boxed().toList();
  }

  @ParameterizedTest
  @ValueSource(
      ints = {
        3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
        28, 29, 30, 31, 32
      })
  void generate_everySize_placesEveryoneOnceAndKeepsSeedsApart(int count) {
    List<Pairing> draw = format.generate(seeds(count));

    var placed = new ArrayList<Long>();
    draw.forEach(pairing -> {
      if (pairing.player1Id() != null) {
        placed.add(pairing.player1Id());
      }
      if (pairing.player2Id() != null) {
        placed.add(pairing.player2Id());
      }
    });
    assertThat(placed).containsExactlyInAnyOrderElementsOf(seeds(count));
    // A knockout needs one match fewer than there are players, and no row is made for a bye.
    assertThat(draw).hasSize(count - 1);
    int rounds = draw.getLast().at().round();
    assertThat(draw.getLast().next()).isNull();
    assertThat(roundWhereTheyCanMeet(draw, 1, 2)).isEqualTo(rounds);
    if (count >= 4) {
      for (int one = 1; one <= 4; one++) {
        for (int other = one + 1; other <= 4; other++) {
          assertThat(roundWhereTheyCanMeet(draw, one, other)).isGreaterThanOrEqualTo(rounds - 1);
        }
      }
    }
  }

  @ParameterizedTest
  @ValueSource(ints = {3, 5, 6, 7, 9, 12, 17, 31})
  void generate_noPowerOfTwo_theTopSeedsStandInTheSecondRound(int count) {
    int size = Integer.highestOneBit(count - 1) * 2;

    List<Long> standing =
        format.generate(seeds(count)).stream()
            .filter(pairing -> pairing.at().round() == 2)
            .flatMap(
                pairing -> java.util.stream.Stream.of(pairing.player1Id(), pairing.player2Id()))
            .filter(java.util.Objects::nonNull)
            .toList();

    assertThat(standing).containsExactlyInAnyOrderElementsOf(seeds(size - count));
  }

  @Test
  void generate_five_pairsFourAndFiveFirst() {
    List<Pairing> draw = format.generate(seeds(5));

    assertThat(draw.getFirst())
        .isEqualTo(new Pairing(new BracketPosition(1, 2), 4L, 5L, new BracketPosition(2, 1)));
    assertThat(draw.get(1).player1Id()).isEqualTo(1L);
    assertThat(draw.get(1).player2Id()).isNull();
    assertThat(draw.get(2).player1Id()).isEqualTo(2L);
    assertThat(draw.get(2).player2Id()).isEqualTo(3L);
  }

  @ParameterizedTest
  @ValueSource(ints = {2, 33})
  void generate_wrongSize_throws(int count) {
    assertThatThrownBy(() -> format.generate(seeds(count)))
        .isInstanceOf(TournamentStateException.class);
  }

  @Test
  void roundName_countsBackFromTheFinal() {
    assertThat(List.of(1, 2, 3, 4).stream().map(round -> format.roundName(round, 4)))
        .containsExactly(
            RoundName.ROUND, RoundName.QUARTERFINALS, RoundName.SEMIFINALS, RoundName.FINAL);
  }

  // Follows both seeds up the bracket until they are in the same match.
  private static int roundWhereTheyCanMeet(List<Pairing> draw, long one, long other) {
    Map<BracketPosition, Pairing> byPosition = new HashMap<>();
    draw.forEach(pairing -> byPosition.put(pairing.at(), pairing));
    List<BracketPosition> path = pathOf(draw, byPosition, one);
    return pathOf(draw, byPosition, other).stream()
        .filter(path::contains)
        .findFirst()
        .orElseThrow()
        .round();
  }

  private static List<BracketPosition> pathOf(
      List<Pairing> draw, Map<BracketPosition, Pairing> byPosition, long seed) {
    Pairing pairing =
        draw.stream()
            .filter(p ->
                Long.valueOf(seed).equals(p.player1Id())
                    || Long.valueOf(seed).equals(p.player2Id()))
            .findFirst()
            .orElseThrow();
    var path = new ArrayList<BracketPosition>();
    path.add(pairing.at());
    while (pairing.next() != null) {
      pairing = byPosition.get(pairing.next());
      path.add(pairing.at());
    }
    return path;
  }
}
