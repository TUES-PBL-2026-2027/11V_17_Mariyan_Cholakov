package bg.deuce.common;

import java.util.List;

/**
 * Published when a group admin ends a dispute and the match counts, with the outcome by name:
 * "KEPT_SCORE" or "USED_PROPOSAL", and the admin who settled it. A dispute that voids the match is
 * a {@link MatchVoidedEvent}.
 */
public record DisputeSettledEvent(
    Long matchId, Long settledById, List<Long> playerIds, String outcome) {}
