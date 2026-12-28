package bg.deuce.tournament.domain;

import java.util.List;

/**
 * The drawn tournament. {@code standings} is null for elimination; {@code myNextMatchId} is the
 * viewer's earliest match that is not decided, null when they have none.
 */
public record Bracket(List<BracketRound> rounds, List<TableRow> standings, Long myNextMatchId) {}
