package bg.deuce.common;

import java.util.List;

/**
 * Published when a match is voided, by whatever route: it never counts and nobody's rating moves.
 */
public record MatchVoidedEvent(Long matchId, List<Long> playerIds) {}
