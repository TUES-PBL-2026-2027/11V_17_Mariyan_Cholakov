package bg.deuce.common;

/** Published when a later match of a tournament gets its second player. */
public record TournamentMatchReadyEvent(Long tournamentId, Long player1Id, Long player2Id) {}
