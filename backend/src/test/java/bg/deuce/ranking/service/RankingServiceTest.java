package bg.deuce.ranking.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import bg.deuce.ranking.domain.RankingEntry;
import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingPage;
import bg.deuce.ranking.domain.RankingPaging;
import bg.deuce.ranking.domain.RankingQuery;
import bg.deuce.ranking.domain.UnknownRankingScopeException;
import bg.deuce.ranking.repository.RankingRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class RankingServiceTest {

  private static final Long USER_ID = 7L;

  private final RankingRepository repository = mock(RankingRepository.class);

  @Test
  void constructor_withTwoScopesOfOneKey_fails() {
    List<RankingScope> scopes = List.of(new CityScope(), new CityScope());

    assertThatThrownBy(() -> new RankingService(scopes, repository))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("city");
  }

  @Test
  void rank_withAnUnknownScope_throws() {
    RankingService service = new RankingService(List.of(new CityScope()), repository);
    RankingQuery query = new RankingQuery("planet", null, RankingPaging.of(null, null));

    assertThatThrownBy(() -> service.rank(USER_ID, query))
        .isInstanceOf(UnknownRankingScopeException.class);
  }

  @Test
  void rank_withAMissingScope_throws() {
    RankingService service = new RankingService(List.of(new CityScope()), repository);
    RankingQuery query = new RankingQuery(null, null, RankingPaging.of(null, null));

    assertThatThrownBy(() -> service.rank(USER_ID, query))
        .isInstanceOf(UnknownRankingScopeException.class);
  }

  @Test
  void rank_usesTheScopeNamedInTheQuery() {
    RankingEntry entry = new RankingEntry(1, USER_ID, "Ana", BigDecimal.valueOf(1600));
    when(repository.findPage(any(RankingFilter.class), any(RankingPaging.class)))
        .thenReturn(List.of(entry));
    when(repository.findOne(any(RankingFilter.class), any(Long.class)))
        .thenReturn(Optional.of(entry));
    RankingService service = new RankingService(List.of(new CityScope()), repository);

    RankingPage page =
        service.rank(USER_ID, new RankingQuery("city", null, RankingPaging.of(1, 5)));

    assertThat(page.entries()).containsExactly(entry);
    assertThat(page.me()).isEqualTo(entry);
    assertThat(page.page()).isEqualTo(1);
    assertThat(page.size()).isEqualTo(5);
  }
}
