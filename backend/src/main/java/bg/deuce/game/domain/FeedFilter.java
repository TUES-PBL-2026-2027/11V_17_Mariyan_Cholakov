package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.time.Instant;

/** What the caller narrows the feed by; null means "not given" until {@link FeedRules#check}. */
public record FeedFilter(
    BigDecimal levelMin,
    BigDecimal levelMax,
    Instant from,
    Instant to,
    Long groupId,
    Integer minReliability,
    Integer maxDistanceKm,
    Integer page,
    Integer size) {}
