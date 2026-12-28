package bg.deuce.tournament.domain;

/** A player as a tournament names them. */
public record TournamentPlayer(Long userId, String displayName) {}
