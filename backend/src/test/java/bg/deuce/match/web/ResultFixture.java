package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * Calls shared by the result tests. Games cannot be posted in the past, so a game is posted for the
 * future and its times are then moved back in the database.
 */
public final class ResultFixture {

  public static final String STRAIGHT_SETS =
      "[{\"games1\": 6, \"games2\": 4}, {\"games1\": 6, \"games2\": 3}]";

  private final MockMvcTester mvc;
  private final JdbcTemplate jdbc;
  private int gamesCreated;

  public ResultFixture(MockMvcTester mvc, JdbcTemplate jdbc) {
    this.mvc = mvc;
    this.jdbc = jdbc;
  }

  public MvcTestResult send(String method, String token, String uri, String json) {
    MockMvcTester.MockMvcRequestBuilder request =
        mvc.method(HttpMethod.valueOf(method)).uri(uri).header("Authorization", token);
    if (json != null) {
      request.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return request.exchange();
  }

  public long userId(String token) {
    return ((Number)
            assertThat(send("GET", token, "/api/me", null))
                .bodyJson()
                .extractingPath("$.id")
                .actual())
        .longValue();
  }

  public static long idOf(MvcTestResult result) {
    return ((Number) assertThat(result).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  /** A game that started the given time ago; the others join it. */
  public long startedGame(String author, String format, Duration startedAgo, String... others) {
    Instant future =
        Instant.now().plus(Duration.ofDays(2)).plus(Duration.ofHours(2L * gamesCreated++));
    Long club = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "format": "%s", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0}
        """
            .formatted(
                club,
                format,
                future.truncatedTo(ChronoUnit.SECONDS),
                future.truncatedTo(ChronoUnit.SECONDS).plus(Duration.ofHours(1)));
    MvcTestResult created = send("POST", author, "/api/games", body);
    assertThat(created).hasStatus(201);
    long id = idOf(created);
    for (String other : List.of(others)) {
      assertThat(send("POST", other, "/api/games/" + id + "/join", null)).hasStatusOk();
    }
    moveStart(id, Instant.now().minus(startedAgo));
    return id;
  }

  public void moveStart(long gameId, Instant startsAt) {
    jdbc.update(
        "UPDATE game_posts SET starts_at = ?, ends_at = ? WHERE id = ?",
        Timestamp.from(startsAt),
        Timestamp.from(startsAt.plus(Duration.ofHours(1))),
        gameId);
  }

  public MvcTestResult enterResult(String token, long gameId, String partnerId, String sets) {
    return send(
        "POST",
        token,
        "/api/games/" + gameId + "/result",
        "{\"partnerId\": %s, \"sets\": %s}".formatted(partnerId, sets));
  }

  public long createGroup(String admin) {
    MvcTestResult group = send("POST", admin, "/api/groups", "{\"name\": \"Club\"}");
    assertThat(group).hasStatus(201);
    return idOf(group);
  }

  public void joinGroup(String token, long groupId) {
    String code =
        jdbc.queryForObject("SELECT invite_code FROM groups WHERE id = ?", String.class, groupId);
    assertThat(send("POST", token, "/api/groups/join/" + code, null)).hasStatusOk();
  }

  public MvcTestResult enterPastResult(
      String token, long groupId, String format, Instant playedAt, String side1, String side2) {
    String body =
        """
        {"format": "%s", "playedAt": "%s", "side1": %s, "side2": %s, "sets": %s}
        """
            .formatted(format, playedAt, side1, side2, STRAIGHT_SETS);
    return send("POST", token, "/api/groups/" + groupId + "/past-results", body);
  }
}
