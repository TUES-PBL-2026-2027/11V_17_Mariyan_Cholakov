package bg.deuce.tournament.domain;

/** A player of a drawn match. */
public record BracketPlayer(Long userId, String displayName, int seed) {}
