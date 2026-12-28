package bg.deuce.tournament.domain;

/** A match of a tournament, as a request names it. */
public record MatchRef(Long tournamentId, Long matchId) {}
