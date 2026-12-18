package bg.deuce.club;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/** Checks the seeded clubs against docs/data/clubs-sofia.csv, where some fields are left empty. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
class ClubSeedTest {

  private static final int CLUB_COUNT = 20;
  private static final int CLUBS_WITH_LOCATION = 11;
  private static final int CLUBS_WITHOUT_DISTRICT = 6;
  // A box around Sofia, same as for the districts.
  private static final double MIN_LAT = 42.5;
  private static final double MAX_LAT = 42.9;
  private static final double MIN_LON = 23.1;
  private static final double MAX_LON = 23.6;

  @Autowired private JdbcTemplate jdbc;

  @Test
  void seededClubs_haveTheExpectedCount() {
    assertThat(count("SELECT count(*) FROM clubs")).isEqualTo(CLUB_COUNT);
  }

  @Test
  void seededClubs_haveLocationOnlyWhereVerified() {
    assertThat(count("SELECT count(*) FROM clubs WHERE location IS NOT NULL"))
        .isEqualTo(CLUBS_WITH_LOCATION);
  }

  @Test
  void seededClubs_haveNoDistrictOnlyWhereUnverified() {
    assertThat(count("SELECT count(*) FROM clubs WHERE district_id IS NULL"))
        .isEqualTo(CLUBS_WITHOUT_DISTRICT);
  }

  @Test
  void seededClubs_withLocation_lieInsideSofiaArea() {
    var outside =
        jdbc.queryForList(
            """
            SELECT name FROM clubs
            WHERE location IS NOT NULL
              AND (ST_Y(location::geometry) NOT BETWEEN ? AND ?
                OR ST_X(location::geometry) NOT BETWEEN ? AND ?)
            """,
            String.class,
            MIN_LAT,
            MAX_LAT,
            MIN_LON,
            MAX_LON);

    assertThat(outside).isEmpty();
  }

  private int count(String sql) {
    return jdbc.queryForObject(sql, Integer.class);
  }
}
