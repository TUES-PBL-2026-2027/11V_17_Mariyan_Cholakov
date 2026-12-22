package bg.deuce.game.domain;

/** Who a player is, and nothing else about them. */
public record PlayerName(Long userId, String displayName) {}
