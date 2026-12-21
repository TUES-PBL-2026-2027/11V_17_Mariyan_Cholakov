package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class MatchFilterTest {

  @Test
  void of_nothingGiven_usesFirstPageDefaultSizeAndEveryStatus() {
    var filter = MatchFilter.of(null, null, null);

    assertThat(filter.page()).isZero();
    assertThat(filter.size()).isEqualTo(MatchRules.DEFAULT_PAGE_SIZE);
    assertThat(filter.statuses()).containsExactlyInAnyOrder(MatchStatus.values());
  }

  @Test
  void statuses_oneGiven_isJustThatOne() {
    assertThat(MatchFilter.of(MatchStatus.DISPUTED, 0, 5).statuses())
        .containsExactly(MatchStatus.DISPUTED);
  }

  @ParameterizedTest
  @ValueSource(ints = {0, 51, -1})
  void of_sizeOutsideTheLimits_throws(int size) {
    assertThatThrownBy(() -> MatchFilter.of(null, 0, size))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void of_negativePage_throws() {
    assertThatThrownBy(() -> MatchFilter.of(null, -1, 10))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void of_largestSize_isAllowed() {
    assertThat(MatchFilter.of(null, 0, MatchRules.MAX_PAGE_SIZE).size()).isEqualTo(50);
  }
}
