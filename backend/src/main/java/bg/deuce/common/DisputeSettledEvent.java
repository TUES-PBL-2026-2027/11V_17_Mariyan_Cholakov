package bg.deuce.common;

import java.util.List;

/**
 * Published when a proposed score is accepted, so the match counts with it. {@code settledById} is
 * the player who accepted it, or null when nobody answered in time; {@code playerIds} are the
 * players to tell, which leaves that one out. A dispute that voids the match is a {@link
 * MatchVoidedEvent}.
 */
public record DisputeSettledEvent(Long matchId, Long settledById, List<Long> playerIds) {}
