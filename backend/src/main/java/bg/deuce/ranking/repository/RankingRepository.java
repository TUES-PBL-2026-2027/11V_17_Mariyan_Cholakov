package bg.deuce.ranking.repository;

import bg.deuce.ranking.domain.RankingEntry;
import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingPaging;
import bg.deuce.rating.domain.Rating;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Reads leaderboards. Plain SQL, because positions need a window function; it reads the tables of
 * rating, user and group directly and imports none of their Java.
 */
@Repository
public class RankingRepository {

  // Ties share a position (RANK, not ROW_NUMBER). The scope's condition is a constant of the
  // scope class; only its values are bound.
  private static final String RANKED =
      """
      WITH ranked AS (
        SELECT r.user_id, u.display_name, r.rating,
               RANK() OVER (ORDER BY r.rating DESC) AS position
          FROM ratings r
          JOIN users u ON u.id = r.user_id
          JOIN player_profiles p ON p.user_id = r.user_id
         WHERE r.rated_matches >= :provisional AND\s\
      """;

  private static final String SELECT_RANKED =
      ") SELECT position, user_id, display_name, rating FROM ranked";

  // The name and id break ties, so a page boundary never shuffles players with equal ratings.
  private static final String PAGE =
      SELECT_RANKED + " ORDER BY position, display_name, user_id LIMIT :limit OFFSET :offset";

  private static final String ONE = SELECT_RANKED + " WHERE user_id = :userId";

  private final JdbcClient jdbc;

  public RankingRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<RankingEntry> findPage(RankingFilter filter, RankingPaging paging) {
    Map<String, Object> values = valuesOf(filter);
    values.put("limit", paging.size());
    values.put("offset", paging.offset());
    return jdbc.sql(RANKED + filter.condition() + PAGE)
        .params(values)
        .query(RankingRepository::toEntry)
        .list();
  }

  /** The caller's own line in the same ranked set; empty when they are not ranked in it. */
  public Optional<RankingEntry> findOne(RankingFilter filter, Long userId) {
    Map<String, Object> values = valuesOf(filter);
    values.put("userId", userId);
    return jdbc.sql(RANKED + filter.condition() + ONE)
        .params(values)
        .query(RankingRepository::toEntry)
        .optional();
  }

  private static Map<String, Object> valuesOf(RankingFilter filter) {
    Map<String, Object> values = new HashMap<>(filter.parameters());
    values.put("provisional", Rating.PROVISIONAL_MATCHES);
    return values;
  }

  private static RankingEntry toEntry(ResultSet row, int rowNumber) throws SQLException {
    return new RankingEntry(
        row.getInt("position"),
        row.getLong("user_id"),
        row.getString("display_name"),
        row.getBigDecimal("rating"));
  }
}
