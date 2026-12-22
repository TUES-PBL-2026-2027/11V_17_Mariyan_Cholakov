package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class MatchStatusTest {

  @Test
  void counting_isTheConfirmedAndTheResolved() {
    assertThat(MatchStatus.counting()).containsExactly(MatchStatus.CONFIRMED, MatchStatus.RESOLVED);
  }
}
