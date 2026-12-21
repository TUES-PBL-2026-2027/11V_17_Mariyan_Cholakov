package bg.deuce.common;

import java.util.List;

/**
 * Published when a result is entered and waits for an answer. {@code awaitingUserIds} are the
 * players who may confirm or dispute it, so the notification feature never has to know whose side
 * entered it.
 */
public record ScoreEnteredEvent(Long matchId, List<Long> awaitingUserIds) {}
