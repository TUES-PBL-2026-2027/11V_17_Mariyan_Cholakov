package bg.deuce;

import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Empties the tables tests create rows in. Groups go before users because groups.created_by has no
 * cascade; memberships, profiles and ratings follow their user or group.
 */
public final class DatabaseCleanup {

  private final JdbcTemplate jdbc;

  public DatabaseCleanup(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void clean() {
    jdbc.update("DELETE FROM groups");
    jdbc.update("DELETE FROM users");
  }
}
