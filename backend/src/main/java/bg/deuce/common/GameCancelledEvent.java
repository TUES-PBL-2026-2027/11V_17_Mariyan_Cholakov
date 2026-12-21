package bg.deuce.common;

import java.time.Instant;

/**
 * Published when a game's author cancels it. {@code otherPlayersIn} tells whether anyone besides
 * the author had a place, because cancelling an empty game lets nobody down.
 */
public record GameCancelledEvent(
    Long authorId, Long gameId, Instant startsAt, Instant cancelledAt, boolean otherPlayersIn) {}
