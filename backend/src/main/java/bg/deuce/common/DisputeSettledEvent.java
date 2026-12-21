package bg.deuce.common;

import java.util.List;

/**
 * Published when a group admin ends a dispute and the match counts, with the outcome by name:
 * "KEPT_SCORE" or "USED_PROPOSAL". A dispute that voids the match is a {@link MatchVoidedEvent}.
 */
public record DisputeSettledEvent(Long matchId, List<Long> playerIds, String outcome) {}
