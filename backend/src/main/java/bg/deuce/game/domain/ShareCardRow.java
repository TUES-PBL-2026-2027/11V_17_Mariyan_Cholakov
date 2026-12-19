package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.time.Instant;

/** One game as the share card query reads it. */
public record ShareCardRow(
    Instant startsAt,
    Instant endsAt,
    String clubName,
    GameFormat format,
    BigDecimal levelMin,
    BigDecimal levelMax,
    GameStatus status,
    long players) {}
