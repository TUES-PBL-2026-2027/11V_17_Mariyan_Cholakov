package bg.deuce.common;

/**
 * Published when a player takes a place in a game, so the author can be told without the
 * notification feature calling back into the game feature.
 */
public record GameJoinedEvent(Long gameId, Long authorId, Long joinerId) {}
