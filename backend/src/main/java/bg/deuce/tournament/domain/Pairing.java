package bg.deuce.tournament.domain;

/**
 * A match of a draw before it has a court and a time. A player is null while the previous round
 * decides it; {@code next} is where the winner goes, null when nowhere.
 */
public record Pairing(BracketPosition at, Long player1Id, Long player2Id, BracketPosition next) {}
