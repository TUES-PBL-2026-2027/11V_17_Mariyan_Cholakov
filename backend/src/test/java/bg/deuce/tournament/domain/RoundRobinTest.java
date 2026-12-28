package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.LongStream;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class RoundRobinTest {

  private final RoundRobin format = new RoundRobin();

  private static List<Long> seeds(int count) {
    return LongStream.rangeClosed(1, count).boxed().toList();
  }

  @ParameterizedTest
  @ValueSource(ints = {3, 4, 5, 6, 7, 8})
  void generate_everySize_everyoneMeetsOnceAndPlaysOnceARound(int count) {
    List<Pairing> draw = format.generate(seeds(count));

    assertThat(draw).hasSize(count * (count - 1) / 2);
    assertThat(draw.stream().map(p -> Set.of(p.player1Id(), p.player2Id())).distinct())
        .hasSize(draw.size());
    assertThat(draw).allSatisfy(p -> assertThat(p.next()).isNull());
    draw.stream()
        .collect(Collectors.groupingBy(p -> p.at().round()))
        .values()
        .forEach(round ->
            assertThat(round.stream().flatMap(p -> Stream.of(p.player1Id(), p.player2Id())))
                .doesNotHaveDuplicates());
    assertThat(draw.getLast().at().round()).isEqualTo(count % 2 == 0 ? count - 1 : count);
  }

  @ParameterizedTest
  @ValueSource(ints = {2, 9})
  void generate_wrongSize_throws(int count) {
    assertThatThrownBy(() -> format.generate(seeds(count)))
        .isInstanceOf(TournamentStateException.class);
  }
}
