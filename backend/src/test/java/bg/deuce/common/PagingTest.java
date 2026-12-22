package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PagingTest {

  @Test
  void of_nothingGiven_isTheFirstPageOfTheDefaultSize() {
    assertThat(Paging.of(null, null)).isEqualTo(new Paging(0, Paging.DEFAULT_SIZE));
  }

  @Test
  void of_theLimits_areAcceptedAndTheOffsetDoesNotOverflow() {
    assertThat(Paging.of(0, Paging.MIN_SIZE).offset()).isZero();
    assertThat(Paging.of(Paging.MAX_PAGE, Paging.MAX_SIZE).offset()).isEqualTo(50_000_000);
  }

  @ParameterizedTest
  @ValueSource(ints = {-1, Paging.MAX_PAGE + 1, Integer.MAX_VALUE})
  void of_pageOutsideTheLimits_throws(int page) {
    assertThatThrownBy(() -> Paging.of(page, null)).isInstanceOf(InvalidPageException.class);
  }

  @ParameterizedTest
  @ValueSource(ints = {-1, 0, Paging.MAX_SIZE + 1})
  void of_sizeOutsideTheLimits_throws(int size) {
    assertThatThrownBy(() -> Paging.of(null, size)).isInstanceOf(InvalidPageException.class);
  }
}
