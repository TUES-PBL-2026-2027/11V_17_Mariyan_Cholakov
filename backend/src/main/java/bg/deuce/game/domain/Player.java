package bg.deuce.game.domain;

import java.math.BigDecimal;

/**
 * A player in a game. The level and rating are null for someone who has no profile or rating row,
 * who is still a player.
 */
public record Player(
    Long userId, String displayName, BigDecimal ntrp, BigDecimal rating, boolean provisional) {}
