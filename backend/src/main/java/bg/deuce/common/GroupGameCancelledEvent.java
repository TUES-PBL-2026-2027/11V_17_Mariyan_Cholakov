package bg.deuce.common;

import java.util.List;

/**
 * Published when a game is cancelled because its group was deleted. It is not a {@link
 * GameCancelledEvent}: no player cancelled it, so the message names nobody.
 */
public record GroupGameCancelledEvent(Long gameId, List<Long> playerIds) {}
