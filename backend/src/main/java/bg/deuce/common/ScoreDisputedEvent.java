package bg.deuce.common;

import java.util.List;

/**
 * Published when a player proposes another score. {@code awaitingUserIds} are the players who may
 * accept or reject it.
 */
public record ScoreDisputedEvent(Long matchId, Long disputedById, List<Long> awaitingUserIds) {}
