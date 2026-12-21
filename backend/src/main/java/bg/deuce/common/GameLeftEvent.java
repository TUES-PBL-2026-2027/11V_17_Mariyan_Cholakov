package bg.deuce.common;

import java.time.Instant;

/**
 * Published when a player (not the author) gives up their place in a game. It carries the start
 * time, so a listener can tell how late it was without calling back into the game feature.
 */
public record GameLeftEvent(Long userId, Long gameId, Instant startsAt, Instant leftAt) {}
