package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.time.Instant;

/** What an author asks for when posting a game, before it is checked by {@link GameRules}. */
public record NewGame(
    Long clubId,
    Long groupId,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    BigDecimal levelMin,
    BigDecimal levelMax,
    boolean courtBooked,
    String note) {}
