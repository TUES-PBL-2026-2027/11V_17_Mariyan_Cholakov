package bg.deuce.game;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record GameResponse(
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
    List<ParticipantResponse> participants) {

  static GameResponse from(GameDetails details) {
    var game = details.game();
    var format = game.getFormat();
    return new GameResponse(
        game.getId(),
        game.getAuthorId(),
        game.getGroupId(),
        game.getClubId(),
        details.clubName(),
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
        format.freeSpots(details.players().size()),
        details.players());
  }
}
