package bg.deuce.game.domain;

import java.time.Instant;

/** One game of the list of a player's games, as the query returns it. */
public record MyGameRow(
    Long id,
    Long authorId,
    Long groupId,
    Long clubId,
    String clubName,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    boolean courtBooked,
    GameStatus status) {}
