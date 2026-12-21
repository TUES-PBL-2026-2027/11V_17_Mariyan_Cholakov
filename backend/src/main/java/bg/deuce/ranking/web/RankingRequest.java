package bg.deuce.ranking.web;

import bg.deuce.ranking.domain.RankingPaging;
import bg.deuce.ranking.domain.RankingQuery;

/**
 * The query string of a leaderboard. The scope is checked by the service, a key by its scope, and
 * the page and size here; a bad one is a 400.
 */
public record RankingRequest(String scope, String key, Integer page, Integer size) {

  RankingQuery toQuery() {
    return new RankingQuery(scope, key, RankingPaging.of(page, size));
  }
}
