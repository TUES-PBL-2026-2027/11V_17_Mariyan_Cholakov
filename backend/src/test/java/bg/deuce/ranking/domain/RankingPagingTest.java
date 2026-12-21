package bg.deuce.ranking.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class RankingPagingTest {

  @Test
  void of_withNothing_givesTheFirstPageOfTheDefaultSize() {
    RankingPaging paging = RankingPaging.of(null, null);

    assertThat(paging.page()).isZero();
    assertThat(paging.size()).isEqualTo(RankingRules.DEFAULT_PAGE_SIZE);
    assertThat(paging.offset()).isZero();
  }

  @Test
  void offset_doesNotOverflowForAHugePage() {
    RankingPaging paging = RankingPaging.of(Integer.MAX_VALUE, RankingRules.MAX_PAGE_SIZE);

    assertThat(paging.offset()).isEqualTo((long) Integer.MAX_VALUE * RankingRules.MAX_PAGE_SIZE);
  }

  @Test
  void of_withANegativePage_throws() {
    assertThatThrownBy(() -> RankingPaging.of(-1, null))
        .isInstanceOf(InvalidRankingPageException.class);
  }

  @Test
  void of_withASizeOutsideTheLimits_throws() {
    assertThatThrownBy(() -> RankingPaging.of(null, 0))
        .isInstanceOf(InvalidRankingPageException.class);
    assertThatThrownBy(() -> RankingPaging.of(null, RankingRules.MAX_PAGE_SIZE + 1))
        .isInstanceOf(InvalidRankingPageException.class);
  }
}
