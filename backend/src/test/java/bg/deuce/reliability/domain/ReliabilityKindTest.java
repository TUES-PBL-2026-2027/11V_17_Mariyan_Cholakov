package bg.deuce.reliability.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ReliabilityKindTest {

  @Test
  void change_isThePointsOfEachRule() {
    assertThat(ReliabilityKind.LATE_CANCEL.change()).isEqualTo(-10);
    assertThat(ReliabilityKind.PLAYED.change()).isEqualTo(2);
  }
}
