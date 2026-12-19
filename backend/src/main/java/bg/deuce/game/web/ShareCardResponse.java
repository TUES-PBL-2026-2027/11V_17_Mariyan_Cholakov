package bg.deuce.game.web;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GameStatus;
import bg.deuce.game.domain.ShareCardRow;
import java.math.BigDecimal;
import java.time.Instant;

/** The public preview of a game. Everyone on the internet may see it, so add fields with care. */
public record ShareCardResponse(
    Instant startsAt,
    Instant endsAt,
    String clubName,
    GameFormat format,
    BigDecimal levelMin,
    BigDecimal levelMax,
    int freeSpots,
    GameStatus status) {

  static ShareCardResponse from(ShareCardRow row) {
    return new ShareCardResponse(
        row.startsAt(),
        row.endsAt(),
        row.clubName(),
        row.format(),
        row.levelMin(),
        row.levelMax(),
        row.format().freeSpots((int) row.players()),
        row.status());
  }
}
