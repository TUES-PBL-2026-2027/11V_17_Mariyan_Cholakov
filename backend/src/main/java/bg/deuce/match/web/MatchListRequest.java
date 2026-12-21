package bg.deuce.match.web;

import bg.deuce.match.domain.MatchFilter;
import bg.deuce.match.domain.MatchStatus;

/** The query string of the match list. Everything is optional; a bad status is a 400. */
public record MatchListRequest(MatchStatus status, Integer page, Integer size) {

  MatchFilter toFilter() {
    return MatchFilter.of(status, page, size);
  }
}
