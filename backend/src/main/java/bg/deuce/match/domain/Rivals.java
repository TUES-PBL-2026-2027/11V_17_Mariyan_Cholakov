package bg.deuce.match.domain;

/** Two players' record against each other, seen by the first of them. */
public record Rivals(Long viewerId, Long rivalId) {}
