package bg.deuce;

import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Empties the tables tests create rows in. Game posts and groups go before users because
 * game_posts.author_id and groups.created_by have no cascade; participants, memberships, profiles
 * and ratings follow their game, user or group.
 */
public final class DatabaseCleanup {

  private final JdbcTemplate jdbc;

  public DatabaseCleanup(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void clean() {
    jdbc.update("DELETE FROM game_posts");
    jdbc.update("DELETE FROM groups");
    jdbc.update("DELETE FROM users");
  }
}
