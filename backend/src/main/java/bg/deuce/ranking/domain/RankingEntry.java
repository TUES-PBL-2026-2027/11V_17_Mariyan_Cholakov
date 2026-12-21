package bg.deuce.ranking.domain;

import java.math.BigDecimal;

/** One player's line on a leaderboard. Players with an equal rating share a position. */
public record RankingEntry(int position, Long userId, String displayName, BigDecimal rating) {}
