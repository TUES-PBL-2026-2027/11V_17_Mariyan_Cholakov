package bg.deuce.common;

import java.time.Instant;
import java.util.List;

/**
 * Published when a match starts to count. It carries everything a listener needs, so the rating,
 * reliability and notification features never call back into the match feature. The format is its
 * name, "SINGLES" or "DOUBLES"; the sides are user ids, and the winner is side 1 or 2.
 */
public record MatchConfirmedEvent(
    Long matchId,
    String format,
    List<Long> side1,
    List<Long> side2,
    int winnerSide,
    Instant confirmedAt) {}
