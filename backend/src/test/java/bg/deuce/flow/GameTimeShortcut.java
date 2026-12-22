package bg.deuce.flow;

import bg.deuce.game.domain.GameRules;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;

/** The only step of the flows that does not go through the API: letting a game's time come. */
final class GameTimeShortcut {

  private final JdbcTemplate jdbc;

  GameTimeShortcut(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  // The API only accepts games in the future and results of games that have started, and the
  // application clock cannot be moved by a test, so the game is moved into the past instead. The
  // end moves with the start, so the game keeps a real length and does not overlap later ones.
  void moveStartIntoThePast(long gameId, Duration startedAgo) {
    Instant startsAt = Instant.now().minus(startedAgo);
    jdbc.update(
        "UPDATE game_posts SET starts_at = ?, ends_at = ? WHERE id = ?",
        Timestamp.from(startsAt),
        Timestamp.from(startsAt.plus(GameRules.MAX_DURATION)),
        gameId);
  }
}
