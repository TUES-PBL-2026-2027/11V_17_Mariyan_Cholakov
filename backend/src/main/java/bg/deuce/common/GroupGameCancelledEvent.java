package bg.deuce.common;

import java.util.List;

/**
 * Published when a game is cancelled because its group was deleted. It is not a {@link
 * GameCancelledEvent}: nobody pulled out, so it must cost nobody reliability.
 */
public record GroupGameCancelledEvent(Long gameId, List<Long> playerIds) {}
