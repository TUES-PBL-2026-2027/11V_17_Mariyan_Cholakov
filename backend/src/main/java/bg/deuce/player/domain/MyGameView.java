package bg.deuce.player.domain;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GameStatus;
import bg.deuce.game.domain.MyGame;
import bg.deuce.game.domain.PlayerName;
import bg.deuce.match.domain.ResultRules;
import java.time.Instant;
import java.util.List;

/**
 * One of the caller's games with what the match feature adds: the match entered for it, and whether
 * a result may be entered now. {@code players} are the others in the game.
 */
public record MyGameView(
    Long id,
    Long clubId,
    String clubName,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    boolean courtBooked,
    GameStatus status,
    boolean hosting,
    int capacity,
    int freeSpots,
    List<PlayerName> players,
    Long matchId,
    boolean canEnterResult) {

  /** The match id is null when no result was entered. */
  public static MyGameView of(MyGame game, Long matchId, Instant now) {
    return new MyGameView(
        game.id(),
        game.clubId(),
        game.clubName(),
        game.format(),
        game.startsAt(),
        game.endsAt(),
        game.courtBooked(),
        game.status(),
        game.hosting(),
        game.format().capacity(),
        game.freeSpots(),
        game.others(),
        matchId,
        matchId == null && ResultRules.allowsResult(game.played(), now));
  }
}
