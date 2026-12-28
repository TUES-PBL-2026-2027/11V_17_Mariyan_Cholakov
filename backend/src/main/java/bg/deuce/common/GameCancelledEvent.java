package bg.deuce.common;

import java.util.List;

/**
 * Published when a game's author cancels it. {@code otherPlayerIds} are those besides the author
 * who still had a place.
 */
public record GameCancelledEvent(Long authorId, Long gameId, List<Long> otherPlayerIds) {}
