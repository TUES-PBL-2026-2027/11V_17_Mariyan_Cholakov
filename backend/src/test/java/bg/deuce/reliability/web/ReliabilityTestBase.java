package bg.deuce.reliability.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * Four players with profiles and calls for the reliability tests. A game is posted for the future,
 * as the API demands, and its start is moved in the database once the others have joined, so a test
 * can put it at any distance from now, even in the past.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
abstract class ReliabilityTestBase {

  static final String STRAIGHT_SETS =
      "[{\"games1\": 6, \"games2\": 4}, {\"games1\": 6, \"games2\": 3}]";

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;

  String ivan;
  String maria;
  String petar;
  String dana;
  private int gamesCreated;

  @BeforeEach
  void setUpPlayers() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    dana = auth.registerPlayer("dana@example.com", "Dana", district);
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  /**
   * A singles game of the author's that starts the given time from now (negative: it started that
   * long ago), after the others have joined it.
   */
  long game(String author, Duration startsIn, String... others) {
    return gameOf("SINGLES", author, startsIn, others);
  }

  long gameOf(String format, String author, Duration startsIn, String... others) {
    Instant posted =
        Instant.now()
            .plus(Duration.ofDays(2))
            .plus(Duration.ofHours(2L * gamesCreated++))
            .truncatedTo(ChronoUnit.SECONDS);
    Long club = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "format": "%s", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0}
        """
            .formatted(club, format, posted, posted.plus(Duration.ofHours(1)));
    MvcTestResult created = send("POST", author, "/api/games", body);
    assertThat(created).hasStatus(201);
    long id = idOf(created);
    for (String other : List.of(others)) {
      assertThat(join(other, id)).hasStatusOk();
    }
    moveStart(id, Instant.now().plus(startsIn));
    return id;
  }

  void moveStart(long gameId, Instant startsAt) {
    jdbc.update(
        "UPDATE game_posts SET starts_at = ?, ends_at = ? WHERE id = ?",
        Timestamp.from(startsAt),
        Timestamp.from(startsAt.plus(Duration.ofHours(1))),
        gameId);
  }

  MvcTestResult join(String token, long gameId) {
    return send("POST", token, "/api/games/" + gameId + "/join", null);
  }

  MvcTestResult leave(String token, long gameId) {
    return send("DELETE", token, "/api/games/" + gameId + "/join", null);
  }

  MvcTestResult cancel(String token, long gameId) {
    return send("POST", token, "/api/games/" + gameId + "/cancel", null);
  }

  /** Enters the score for a game; the partner is the id of the player's partner, or "null". */
  long enterResult(String token, long gameId, String partnerId) {
    MvcTestResult entered =
        send(
            "POST",
            token,
            "/api/games/" + gameId + "/result",
            "{\"partnerId\": %s, \"sets\": %s}".formatted(partnerId, STRAIGHT_SETS));
    assertThat(entered).hasStatus(201);
    return idOf(entered);
  }

  void confirm(String token, long matchId) {
    assertThat(send("POST", token, "/api/matches/" + matchId + "/confirm", null)).hasStatusOk();
  }

  MvcTestResult send(String method, String token, String uri, String json) {
    MockMvcTester.MockMvcRequestBuilder request =
        mvc.method(HttpMethod.valueOf(method)).uri(uri).header("Authorization", token);
    if (json != null) {
      request.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return request.exchange();
  }

  long userId(String token) {
    return ((Number)
            assertThat(send("GET", token, "/api/me", null))
                .bodyJson()
                .extractingPath("$.id")
                .actual())
        .longValue();
  }

  static long idOf(MvcTestResult result) {
    return ((Number) assertThat(result).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  int reliabilityOf(String token) {
    return jdbc.queryForObject(
        "SELECT reliability FROM player_profiles WHERE user_id = ?", Integer.class, userId(token));
  }

  void setReliability(String token, int score) {
    jdbc.update(
        "UPDATE player_profiles SET reliability = ? WHERE user_id = ?", score, userId(token));
  }

  /** The kinds of the player's recorded changes, oldest first. */
  List<String> eventKindsOf(String token) {
    return jdbc.queryForList(
        "SELECT kind FROM reliability_events WHERE user_id = ? ORDER BY id",
        String.class,
        userId(token));
  }
}
