package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class PublicGameControllerTest {

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private final Instant start =
      Instant.now().plus(Duration.ofDays(2)).truncatedTo(ChronoUnit.SECONDS);

  private String ivan;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    ivan = new AuthTestSupport(mvc).registerPlayer("ivan@example.com", "Ivan", district);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void shareCard_withoutToken_returnsExactlyThePublicFields() {
    MvcTestResult created = createGame(null);

    MvcTestResult response = card(shareCodeOf(created));

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$")
        .asMap()
        .containsOnlyKeys(
            "startsAt",
            "endsAt",
            "clubName",
            "format",
            "levelMin",
            "levelMax",
            "freeSpots",
            "status");
    assertThat(response).bodyJson().extractingPath("$.startsAt").isEqualTo(start.toString());
    assertThat(response).bodyJson().extractingPath("$.clubName").isNotNull();
    assertThat(response).bodyJson().extractingPath("$.format").isEqualTo("DOUBLES");
    assertThat(response).bodyJson().extractingPath("$.levelMin").isEqualTo(3.0);
    assertThat(response).bodyJson().extractingPath("$.freeSpots").isEqualTo(3);
    assertThat(response).bodyJson().extractingPath("$.status").isEqualTo("OPEN");
  }

  @Test
  void shareCard_ofGroupGame_isShown() {
    MvcTestResult group =
        mvc.post()
            .uri("/api/groups")
            .header("Authorization", ivan)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\": \"Club\"}")
            .exchange();

    MvcTestResult created = createGame(field(group, "id"));

    assertThat(card(shareCodeOf(created))).hasStatusOk();
  }

  @ParameterizedTest
  @ValueSource(strings = {"AAAAAAAAAA", "not-a-code", "AAAAAAAAAAAAAAAAAAAAAAAAA"})
  void shareCard_unknownCode_returnsNotFound(String code) {
    assertThat(card(code)).hasStatus(404);
  }

  @Test
  void publicPath_isOpenForReadingOnly() {
    assertThat(mvc.post().uri("/api/public/games/AAAAAAAAAA").exchange()).hasStatus(401);
  }

  private MvcTestResult createGame(Object groupId) {
    Long clubId = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "format": "DOUBLES", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0, "note": "Secret", "groupId": %s}
        """
            .formatted(clubId, start, start.plus(Duration.ofHours(1)), groupId);
    MvcTestResult response =
        mvc.post()
            .uri("/api/games")
            .header("Authorization", ivan)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body)
            .exchange();
    assertThat(response).hasStatus(201);
    return response;
  }

  private MvcTestResult card(String shareCode) {
    return mvc.get().uri("/api/public/games/{code}", shareCode).exchange();
  }

  private static String shareCodeOf(MvcTestResult created) {
    return (String) field(created, "shareCode");
  }

  private static Object field(MvcTestResult response, String name) {
    Map<?, ?> body = (Map<?, ?>) assertThat(response).bodyJson().extractingPath("$").actual();
    return body.get(name);
  }
}
