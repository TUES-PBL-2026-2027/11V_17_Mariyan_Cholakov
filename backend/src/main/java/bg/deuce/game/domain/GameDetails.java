package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** A game with its club's name and the players in it. */
public record GameDetails(
    Long id,
    Long authorId,
    Long groupId,
    Long clubId,
    String clubName,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    BigDecimal levelMin,
    BigDecimal levelMax,
    GameStatus status,
    boolean courtBooked,
    String note,
    String shareCode,
    int capacity,
    int freeSpots,
    List<Player> participants) {

  public static GameDetails of(GamePost game, String clubName, List<Player> players) {
    GameFormat format = game.getFormat();
    return new GameDetails(
        game.getId(),
        game.getAuthorId(),
        game.getGroupId(),
        game.getClubId(),
        clubName,
        format,
        game.getStartsAt(),
        game.getEndsAt(),
        game.getLevelMin(),
        game.getLevelMax(),
        game.getStatus(),
        game.isCourtBooked(),
        game.getNote(),
        game.getShareCode(),
        format.capacity(),
        format.freeSpots(players.size()),
        players);
  }
}
