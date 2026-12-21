package bg.deuce.reliability.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ReliabilityKindTest {

  @Test
  void change_isThePointsOfEachRule() {
    assertThat(ReliabilityKind.LATE_CANCEL.change()).isEqualTo(-10);
    assertThat(ReliabilityKind.NO_SHOW.change()).isEqualTo(-20);
    assertThat(ReliabilityKind.PLAYED.change()).isEqualTo(2);
  }

  @Test
  void noShow_costsMoreThanALateCancel() {
    assertThat(ReliabilityKind.NO_SHOW.change()).isLessThan(ReliabilityKind.LATE_CANCEL.change());
  }
}
