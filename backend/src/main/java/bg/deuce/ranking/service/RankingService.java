package bg.deuce.ranking.service;

import bg.deuce.ranking.domain.RankingEntry;
import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingPage;
import bg.deuce.ranking.domain.RankingQuery;
import bg.deuce.ranking.domain.UnknownRankingScopeException;
import bg.deuce.ranking.repository.RankingRepository;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading a leaderboard through the scope the caller asked for. */
@Service
public class RankingService {

  private final Map<String, RankingScope> scopes;
  private final RankingRepository rankings;

  /** Two scopes with one key make {@code toMap} throw, so the application does not start. */
  public RankingService(List<RankingScope> scopes, RankingRepository rankings) {
    this.scopes = scopes.stream().collect(Collectors.toMap(RankingScope::key, Function.identity()));
    this.rankings = rankings;
  }

  @Transactional(readOnly = true)
  public RankingPage rank(Long userId, RankingQuery query) {
    RankingScope scope = scopes.get(query.scope());
    if (scope == null) {
      throw new UnknownRankingScopeException(query.scope());
    }
    RankingFilter filter = scope.filterFor(userId, query.key());
    List<RankingEntry> entries = rankings.findPage(filter, query.paging());
    RankingEntry me = rankings.findOne(filter, userId).orElse(null);
    return new RankingPage(entries, me, query.paging().page(), query.paging().size());
  }
}
