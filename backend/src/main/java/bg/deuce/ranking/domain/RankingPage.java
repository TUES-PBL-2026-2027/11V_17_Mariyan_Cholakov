package bg.deuce.ranking.domain;

import java.util.List;

/**
 * One page of a leaderboard, counted from 0. {@code me} is the caller's own line, whatever page it
 * is on; it is null when the caller is not ranked in this scope.
 */
public record RankingPage(List<RankingEntry> entries, RankingEntry me, int page, int size) {}
