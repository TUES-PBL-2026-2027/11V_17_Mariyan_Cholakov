package bg.deuce.tournament.domain;

import java.math.BigDecimal;

/** An entrant with their current rating; the seed is null until the draw is made. */
public record Entrant(
    Long userId, String displayName, BigDecimal rating, boolean provisional, Integer seed) {}
