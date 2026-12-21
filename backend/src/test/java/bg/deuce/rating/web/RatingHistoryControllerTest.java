package bg.deuce.rating.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.json.AbstractJsonContentAssert;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class RatingHistoryControllerTest {

  private static final long UNKNOWN_PLAYER = 999_999L;

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void ratingHistory_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/players/1/rating-history").exchange()).hasStatus(401);
  }

  @Test
  void ratingHistory_unknownPlayer_returnsNotFound() {
    String token = new AuthTestSupport(mvc).registerAndLogin("ana@example.com", "Ana");

    MvcTestResult response =
        mvc.get()
            .uri("/api/players/" + UNKNOWN_PLAYER + "/rating-history")
            .header("Authorization", token)
            .exchange();

    assertThat(response).hasStatus(404);
  }

  @Test
  void ratingHistory_playerWithoutRatedMatches_returnsTheStartingRatingAndNoEntries() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    String token = new AuthTestSupport(mvc).registerPlayer("ana@example.com", "Ana", district);
    long id =
        jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "ana@example.com");

    MvcTestResult response =
        mvc.get()
            .uri("/api/players/" + id + "/rating-history")
            .header("Authorization", token)
            .exchange();

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.rating").isEqualTo(1500.0);
    json.extractingPath("$.ratedMatches").isEqualTo(0);
    json.extractingPath("$.provisional").isEqualTo(true);
    json.extractingPath("$.entries.length()").isEqualTo(0);
  }
}
