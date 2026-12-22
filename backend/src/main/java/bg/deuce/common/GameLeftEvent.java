package bg.deuce.common;

import java.time.Instant;

/**
 * Published when a player (not the author) gives up their place in a game. It carries the start
 * time and the author, so a listener can tell how late it was and whom to tell without calling back
 * into the game feature.
 */
public record GameLeftEvent(
    Long userId, Long gameId, Long authorId, Instant startsAt, Instant leftAt) {}
