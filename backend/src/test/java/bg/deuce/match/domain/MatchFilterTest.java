package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.common.Paging;
import org.junit.jupiter.api.Test;

class MatchFilterTest {

  @Test
  void of_nothingGiven_usesFirstPageDefaultSizeAndEveryStatus() {
    var filter = MatchFilter.of(null, null, null);

    assertThat(filter.page()).isZero();
    assertThat(filter.size()).isEqualTo(Paging.DEFAULT_SIZE);
    assertThat(filter.statuses()).containsExactlyInAnyOrder(MatchStatus.values());
  }

  @Test
  void statuses_oneGiven_isJustThatOne() {
    assertThat(MatchFilter.of(MatchStatus.DISPUTED, 0, 5).statuses())
        .containsExactly(MatchStatus.DISPUTED);
  }
}
