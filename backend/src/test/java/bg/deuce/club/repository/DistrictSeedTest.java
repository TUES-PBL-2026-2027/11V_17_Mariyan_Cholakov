package bg.deuce.club.repository;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/** Checks the seeded data itself: a swapped latitude/longitude would put a district far away. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
class DistrictSeedTest {

  private static final int SOFIA_DISTRICT_COUNT = 24;
  // A box around Sofia: Банкя is the far west, Кремиковци the far north-east.
  private static final double MIN_LAT = 42.5;
  private static final double MAX_LAT = 42.9;
  private static final double MIN_LON = 23.1;
  private static final double MAX_LON = 23.6;

  @Autowired private JdbcTemplate jdbc;

  @Test
  void seededDistricts_haveTheExpectedCount() {
    assertThat(jdbc.queryForObject("SELECT count(*) FROM districts", Integer.class))
        .isEqualTo(SOFIA_DISTRICT_COUNT);
  }

  @Test
  void seededDistricts_haveUniqueNames() {
    assertThat(jdbc.queryForObject("SELECT count(DISTINCT name) FROM districts", Integer.class))
        .isEqualTo(SOFIA_DISTRICT_COUNT);
  }

  @Test
  void seededDistricts_haveCentreInsideSofiaArea() {
    List<String> outside =
        jdbc.queryForList(
            """
            SELECT name FROM districts
            WHERE ST_Y(centre::geometry) NOT BETWEEN ? AND ?
               OR ST_X(centre::geometry) NOT BETWEEN ? AND ?
            """,
            String.class,
            MIN_LAT,
            MAX_LAT,
            MIN_LON,
            MAX_LON);

    assertThat(outside).isEmpty();
  }
}
