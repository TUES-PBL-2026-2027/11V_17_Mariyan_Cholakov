package bg.deuce.game.domain;

import java.time.Instant;
import java.util.List;

/** A game as a result is entered for it: what was planned and who is playing. */
public record PlayedGame(
    Long gameId,
    Long groupId,
    GameFormat format,
    Instant startsAt,
    GameStatus status,
    List<Long> activePlayerIds) {

  public static PlayedGame of(GamePost game, List<Long> activePlayerIds) {
    return new PlayedGame(
        game.getId(),
        game.getGroupId(),
        game.getFormat(),
        game.getStartsAt(),
        game.getStatus(),
        activePlayerIds);
  }

  public boolean isCancelled() {
    return status == GameStatus.CANCELLED;
  }

  public boolean hasPlayer(Long userId) {
    return activePlayerIds.contains(userId);
  }
}
