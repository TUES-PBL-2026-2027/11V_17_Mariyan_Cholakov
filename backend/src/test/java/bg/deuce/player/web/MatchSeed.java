package bg.deuce.player.web;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Writes matches straight into the tables, so a test can have a match in any status and any number
 * of them without going through the confirm and dispute calls.
 */
final class MatchSeed {

  /**
   * What was played. Sets are written "6-4", "7-6/5-7" (games, then the tiebreak points) or
   * "tb:8-10" for a deciding match tiebreak. The side that won is 1 or 2.
   */
  record Played(String status, Instant playedAt, int winnerSide, List<String> sets) {}

  private record Sides(List<Long> side1, List<Long> side2) {}

  private final JdbcTemplate jdbc;

  MatchSeed(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  long singles(Played played, long side1, long side2) {
    return insert("SINGLES", played, new Sides(List.of(side1), List.of(side2)));
  }

  long doubles(Played played, List<Long> side1, List<Long> side2) {
    return insert("DOUBLES", played, new Sides(side1, side2));
  }

  private long insert(String format, Played played, Sides sides) {
    long id = insertMatch(format, played, sides.side1().getFirst());
    for (int index = 0; index < played.sets().size(); index++) {
      insertSet(id, index + 1, played.sets().get(index));
    }
    sides.side1().forEach(user -> insertPlayer(id, user, 1));
    sides.side2().forEach(user -> insertPlayer(id, user, 2));
    return id;
  }

  private long insertMatch(String format, Played played, long enteredBy) {
    Timestamp playedAt = Timestamp.from(played.playedAt());
    // The table requires a confirmation time exactly for the statuses that count.
    Timestamp confirmedAt =
        List.of("CONFIRMED", "RESOLVED").contains(played.status()) ? playedAt : null;
    return jdbc.queryForObject(
        """
        INSERT INTO matches (source, format, status, played_at, entered_by, winner_side,
                             confirm_deadline, confirmed_at)
        VALUES ('PAST_RESULT', ?, ?, ?, ?, ?, ?, ?) RETURNING id
        """,
        Long.class,
        format,
        played.status(),
        playedAt,
        enteredBy,
        played.winnerSide(),
        playedAt,
        confirmedAt);
  }

  private void insertPlayer(long matchId, long userId, int side) {
    jdbc.update(
        "INSERT INTO match_players (match_id, user_id, side) VALUES (?, ?, ?)",
        matchId,
        userId,
        side);
  }

  private void insertSet(long matchId, int number, String set) {
    boolean matchTiebreak = set.startsWith("tb:");
    String[] parts = set.replace("tb:", "").split("/");
    int[] games = pair(parts[0]);
    int[] points = parts.length > 1 ? pair(parts[1]) : null;
    if (matchTiebreak) {
      points = games;
      games = null;
    }
    jdbc.update(
        """
        INSERT INTO match_sets (match_id, set_no, games_side1, games_side2, tiebreak_side1,
                                tiebreak_side2, is_match_tiebreak)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        matchId,
        number,
        games == null ? null : games[0],
        games == null ? null : games[1],
        points == null ? null : points[0],
        points == null ? null : points[1],
        matchTiebreak);
  }

  private static int[] pair(String text) {
    String[] numbers = text.split("-");
    return new int[] {Integer.parseInt(numbers[0]), Integer.parseInt(numbers[1])};
  }
}
