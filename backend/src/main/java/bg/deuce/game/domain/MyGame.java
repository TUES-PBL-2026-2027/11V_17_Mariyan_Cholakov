package bg.deuce.game.domain;

import java.time.Instant;
import java.util.List;

/**
 * One of a player's games: where and when, whether they posted it, and who else is playing. {@code
 * played} holds every active player, the player themself included, for the rules that count them.
 */
public record MyGame(
    Long id,
    Long clubId,
    String clubName,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    boolean courtBooked,
    GameStatus status,
    boolean hosting,
    List<PlayerName> others,
    PlayedGame played) {

  /** The players are everyone still in the game, the user among them. */
  public static MyGame of(MyGameRow row, Long userId, List<PlayerName> players) {
    List<Long> playerIds = players.stream().map(PlayerName::userId).toList();
    return new MyGame(
        row.id(),
        row.clubId(),
        row.clubName(),
        row.format(),
        row.startsAt(),
        row.endsAt(),
        row.courtBooked(),
        row.status(),
        row.authorId().equals(userId),
        players.stream().filter(player -> !player.userId().equals(userId)).toList(),
        new PlayedGame(
            row.id(), row.groupId(), row.format(), row.startsAt(), row.status(), playerIds));
  }

  public int freeSpots() {
    return format.freeSpots(played.activePlayerIds().size());
  }
}
