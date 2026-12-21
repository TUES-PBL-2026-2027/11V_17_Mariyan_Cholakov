package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.game.domain.GameNotFoundException;
import bg.deuce.game.domain.GamePost;
import java.io.UnsupportedEncodingException;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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
class GameControllerTest {

  private static final long UNKNOWN_ID = 999_999L;

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private final Instant start =
      Instant.now().plus(Duration.ofDays(2)).truncatedTo(ChronoUnit.SECONDS);

  private String ivan;
  private String maria;
  private long clubId;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    clubId = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void everyEndpoint_withoutToken_returnsUnauthorized() {
    assertThat(
            mvc.post()
                .uri("/api/games")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .exchange())
        .hasStatus(401);
    assertThat(mvc.get().uri("/api/games/1").exchange()).hasStatus(401);
  }

  @Test
  void create_validSingles_returnsCreatedGameWithAuthorAsFirstPlayer() {
    MvcTestResult response = create(ivan, validBody());

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.format").isEqualTo("SINGLES");
    assertThat(response).bodyJson().extractingPath("$.status").isEqualTo("OPEN");
    assertThat(response).bodyJson().extractingPath("$.capacity").isEqualTo(2);
    assertThat(response).bodyJson().extractingPath("$.freeSpots").isEqualTo(1);
    assertThat(response).bodyJson().extractingPath("$.courtBooked").isEqualTo(false);
    assertThat(response).bodyJson().extractingPath("$.groupId").isNull();
    assertThat(response).bodyJson().extractingPath("$.clubName").isNotNull();
    assertThat(response)
        .bodyJson()
        .extractingPath("$.shareCode")
        .asString()
        .hasSize(InviteCodeGenerator.CODE_LENGTH);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.participants[*].displayName")
        .asArray()
        .containsExactly("Ivan");
  }

  @Test
  void get_cityGame_isVisibleToAnyoneWithoutEmails() throws UnsupportedEncodingException {
    Map<String, Object> body = validBody();
    body.put("format", "DOUBLES");
    body.put("courtBooked", true);
    body.put("note", "  Bring balls ");
    MvcTestResult created = create(ivan, body);

    MvcTestResult response = get(maria, idOf(created));

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.startsAt").isEqualTo(start.toString());
    assertThat(response).bodyJson().extractingPath("$.levelMin").isEqualTo(3.0);
    assertThat(response).bodyJson().extractingPath("$.levelMax").isEqualTo(4.0);
    assertThat(response).bodyJson().extractingPath("$.note").isEqualTo("Bring balls");
    assertThat(response).bodyJson().extractingPath("$.courtBooked").isEqualTo(true);
    assertThat(response).bodyJson().extractingPath("$.capacity").isEqualTo(4);
    assertThat(response).bodyJson().extractingPath("$.freeSpots").isEqualTo(3);
    assertThat(response.getResponse().getContentAsString()).doesNotContain("email", "@example.com");
  }

  @Test
  void get_playerWhoLeft_isNotListedOrCounted() {
    int id = idOf(create(ivan, validBody()));
    jdbc.update("UPDATE game_participants SET left_at = now() WHERE game_post_id = ?", id);

    MvcTestResult response = get(ivan, id);

    assertThat(response).bodyJson().extractingPath("$.participants").asArray().isEmpty();
    assertThat(response).bodyJson().extractingPath("$.freeSpots").isEqualTo(2);
  }

  @Test
  void get_unknownGame_returnsNotFound() {
    assertThat(get(ivan, UNKNOWN_ID)).hasStatus(404);
  }

  @Test
  void groupGame_isCreatedByMembersAndHiddenFromOthers() throws UnsupportedEncodingException {
    MvcTestResult group = createGroup(ivan);
    Map<String, Object> body = validBody();
    body.put("groupId", idOf(group));
    MvcTestResult created = create(ivan, body);
    assertThat(created).hasStatus(201);

    MvcTestResult hidden = get(maria, idOf(created));

    assertThat(hidden).hasStatus(404);
    assertThat(hidden)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new GameNotFoundException().getMessage());
    assertThat(create(maria, body)).hasStatus(404);
    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    assertThat(mvc.post().uri("/api/groups/join/" + code).header("Authorization", maria).exchange())
        .hasStatusOk();
    assertThat(get(maria, idOf(created))).hasStatusOk();
  }

  @Test
  void create_unknownGroup_returnsNotFound() {
    Map<String, Object> body = validBody();
    body.put("groupId", UNKNOWN_ID);

    assertThat(create(ivan, body)).hasStatus(404);
  }

  @ParameterizedTest
  @CsvSource(
      nullValues = "null",
      value = {
        "clubId, null",
        "clubId, 999999",
        "format, null",
        "format, TRIPLES",
        "startsAt, null",
        "startsAt, tomorrow",
        "startsAt, 2020-01-01T10:00:00Z",
        "startsAt, +1000000-01-01T10:00:00Z",
        "endsAt, null",
        "endsAt, 2020-01-01T12:00:00Z",
        "endsAt, +1000000-01-01T10:00:00Z",
        "levelMin, null",
        "levelMin, 3.3",
        "levelMin, 4.5",
        "levelMin, 1e999999999",
        "levelMax, null",
        "levelMax, 5.5",
        "note, a\\u0000b"
      })
  void create_badField_returnsBadRequestAndSavesNothing(String field, String value) {
    Map<String, Object> body = validBody();
    body.put(field, value);

    assertThat(create(ivan, body)).hasStatus(400);
    assertThat(jdbc.queryForObject("SELECT count(*) FROM game_posts", Integer.class)).isZero();
  }

  @Test
  void create_noteLongerThan300_returnsBadRequest() {
    Map<String, Object> body = validBody();
    body.put("note", "x".repeat(GamePost.NOTE_MAX_LENGTH + 1));

    assertThat(create(ivan, body)).hasStatus(400);
  }

  @Test
  void create_noteOfExactly300_isAccepted() {
    Map<String, Object> body = validBody();
    body.put("note", "x".repeat(GamePost.NOTE_MAX_LENGTH));

    assertThat(create(ivan, body)).hasStatus(201);
  }

  private Map<String, Object> validBody() {
    var body = new LinkedHashMap<String, Object>();
    body.put("clubId", clubId);
    body.put("format", "SINGLES");
    body.put("startsAt", start.toString());
    body.put("endsAt", start.plus(Duration.ofHours(1)).toString());
    body.put("levelMin", 3.0);
    body.put("levelMax", 4.0);
    return body;
  }

  private MvcTestResult create(String token, Map<String, Object> body) {
    List<String> fields =
        body.entrySet().stream()
            .map(field -> "\"%s\": %s".formatted(field.getKey(), json(field.getValue())))
            .toList();
    return mvc.post()
        .uri("/api/games")
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{" + String.join(", ", fields) + "}")
        .exchange();
  }

  private static String json(Object value) {
    if (value instanceof String text) {
      // Numbers given as text in the CSV rows are read by Jackson all the same.
      return "\"" + text + "\"";
    }
    return String.valueOf(value);
  }

  private MvcTestResult createGroup(String token) {
    return mvc.post()
        .uri("/api/groups")
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"name\": \"Club\"}")
        .exchange();
  }

  private MvcTestResult get(String token, long id) {
    return mvc.get().uri("/api/games/" + id).header("Authorization", token).exchange();
  }

  private static int idOf(MvcTestResult created) {
    return (Integer) assertThat(created).bodyJson().extractingPath("$.id").actual();
  }
}
