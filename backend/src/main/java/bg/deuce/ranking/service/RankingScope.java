package bg.deuce.ranking.service;

import bg.deuce.ranking.domain.RankingFilter;

/** One way to slice the leaderboard. A new scope is a new implementation, nothing else changes. */
public interface RankingScope {

  /** The value of the {@code scope} request parameter this scope answers to. */
  String key();

  /** Which players this scope ranks for the caller and the request's {@code key}. */
  RankingFilter filterFor(Long userId, String key);
}
