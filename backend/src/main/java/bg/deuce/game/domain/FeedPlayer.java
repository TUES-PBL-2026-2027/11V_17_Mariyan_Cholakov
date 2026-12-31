package bg.deuce.game.domain;

import java.math.BigDecimal;

/** A player as a feed item shows them. The level is null for someone without a profile. */
public record FeedPlayer(Long userId, String displayName, BigDecimal ntrp) {}
