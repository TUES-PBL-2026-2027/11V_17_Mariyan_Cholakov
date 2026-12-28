package bg.deuce.common;

/**
 * Published when a player (not the author) gives up their place in a game. It carries the author,
 * so a listener can tell whom to tell without calling back into the game feature.
 */
public record GameLeftEvent(Long userId, Long gameId, Long authorId) {}
