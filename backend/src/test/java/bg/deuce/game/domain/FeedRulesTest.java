package bg.deuce.game.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.common.DomainException;
import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class FeedRulesTest {

  private static final Instant DAY = Instant.parse("2027-01-10T10:00:00Z");

  @Test
  void check_nothingGiven_fillsDefaults() {
    FeedFilter filter = FeedRules.check(new FeedFilter(null, null, null, null, null, null, null));

    assertThat(filter.levelMin()).isEqualByComparingTo("2.5");
    assertThat(filter.levelMax()).isEqualByComparingTo("5.0");
    assertThat(filter.from()).isEqualTo(FeedRules.EARLIEST_DATE);
    assertThat(filter.to()).isEqualTo(FeedRules.LATEST_DATE);
    assertThat(filter.page()).isZero();
    assertThat(filter.size()).isEqualTo(FeedRules.DEFAULT_PAGE_SIZE);
  }

  @Test
  void check_levelsInTheWrongOrder_throws() {
    FeedFilter filter =
        new FeedFilter(new BigDecimal("4.0"), new BigDecimal("3.0"), null, null, null, null, null);

    assertRefused(filter);
  }

  @Test
  void check_fromAfterTo_throws() {
    assertRefused(new FeedFilter(null, null, DAY.plusSeconds(1), DAY, null, null, null));
  }

  @Test
  void check_datesOutOfRange_throws() {
    assertRefused(new FeedFilter(null, null, Instant.MAX, null, null, null, null));
    assertRefused(new FeedFilter(null, null, null, Instant.MIN, null, null, null));
  }

  @Test
  void check_badPaging_throws() {
    assertRefused(new FeedFilter(null, null, null, null, null, -1, null));
    assertRefused(new FeedFilter(null, null, null, null, null, null, 0));
    assertRefused(new FeedFilter(null, null, null, null, null, null, FeedRules.MAX_PAGE_SIZE + 1));
  }

  private static void assertRefused(FeedFilter filter) {
    assertThatThrownBy(() -> FeedRules.check(filter)).isInstanceOf(DomainException.class);
  }
}
