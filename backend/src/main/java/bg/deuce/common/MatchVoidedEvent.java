package bg.deuce.common;

import java.util.List;

/**
 * Published when a match is voided: it never counts and nobody's rating moves. {@code playerIds}
 * are the players to tell, which leaves out the one who caused it.
 */
public record MatchVoidedEvent(Long matchId, List<Long> playerIds) {}
