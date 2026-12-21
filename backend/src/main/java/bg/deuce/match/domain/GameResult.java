package bg.deuce.match.domain;

/** The result a player enters after a game; the partner is for doubles only. */
public record GameResult(Long partnerId, Score score) {}
