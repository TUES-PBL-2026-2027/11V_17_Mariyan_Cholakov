package bg.deuce.tournament.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.web.ResultFixture;
import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import java.io.UnsupportedEncodingException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * A group with an admin who does not play, players whose ratings fall in the order of the list, and
 * calls for running a tournament.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
public abstract class TournamentApiTestBase {

  protected static final String STRAIGHT_SETS = ResultFixture.STRAIGHT_SETS;
  protected static final ZoneId ZONE = ZoneId.of("Europe/Sofia");
  // Far enough ahead for every first match to lie in the future, and within a year of today.
  protected static final LocalDate DAY = LocalDate.now(ZONE).plusDays(30);

  @Autowired protected MockMvcTester mvc;
  @Autowired protected JdbcTemplate jdbc;
  protected ResultFixture fixture;

  protected String admin;
  protected final List<String> players = new ArrayList<>();
  protected long group;
  protected long district;

  @BeforeEach
  void setUpGroup() {
    district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    fixture = new ResultFixture(mvc, jdbc);
    admin = new AuthTestSupport(mvc).registerPlayer("admin@example.com", "Admin", district);
    group = fixture.createGroup(admin);
    players.clear();
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  /** Members of the group, the first rated highest. */
  protected void addPlayers(int count) {
    var auth = new AuthTestSupport(mvc);
    for (int i = 1; i <= count; i++) {
      String token = auth.registerPlayer("p" + i + "@example.com", "Player " + i, district);
      fixture.joinGroup(token, group);
      jdbc.update("UPDATE ratings SET rating = ? WHERE user_id = ?", 2000 - 50 * i, id(token));
      players.add(token);
    }
  }

  protected long id(String token) {
    return fixture.userId(token);
  }

  protected MvcTestResult send(String method, String token, String uri, String json) {
    return fixture.send(method, token, uri, json);
  }

  /** The instant at which Sofia clocks show this time on the tournament's day. */
  protected static String onDay(int hour) {
    return DAY.atTime(LocalTime.of(hour, 0)).atZone(ZONE).toInstant().toString();
  }

  protected MvcTestResult create(String token, String format) {
    return create(token, format, DAY);
  }

  protected MvcTestResult create(String token, String format, LocalDate startsOn) {
    return send(
        "POST",
        token,
        "/api/groups/" + group + "/tournaments",
        "{\"name\": \"Spring Cup\", \"format\": \"%s\", \"startsOn\": \"%s\"}"
            .formatted(format, startsOn));
  }

  protected MvcTestResult enter(String token, long tournament) {
    return send("POST", token, "/api/tournaments/" + tournament + "/entries", null);
  }

  protected MvcTestResult draw(String token, long tournament, int courts) {
    return send(
        "POST",
        token,
        "/api/tournaments/" + tournament + "/draw",
        "{\"courts\": %d, \"firstMatchAt\": \"10:00\", \"matchMinutes\": 90}".formatted(courts));
  }

  /** An open tournament that the first {@code count} players have entered. */
  protected long entered(String format, int count) {
    addPlayers(count);
    MvcTestResult created = create(admin, format);
    assertThat(created).hasStatus(201);
    long tournament = ResultFixture.idOf(created);
    players.forEach(token -> assertThat(enter(token, tournament)).hasStatusOk());
    return tournament;
  }

  protected long drawn(String format, int count) {
    long tournament = entered(format, count);
    assertThat(draw(admin, tournament, 2)).hasStatusOk();
    return tournament;
  }

  protected static String body(MvcTestResult result) {
    try {
      return result.getResponse().getContentAsString();
    } catch (UnsupportedEncodingException e) {
      throw new IllegalStateException(e);
    }
  }

  protected DocumentContext bracket(long tournament) {
    MvcTestResult result = send("GET", admin, "/api/tournaments/" + tournament + "/bracket", null);
    assertThat(result).hasStatusOk();
    return JsonPath.parse(body(result));
  }

  /** The bracket id of the match in the given round and position. */
  protected long matchAt(long tournament, int round, int position) {
    return jdbc.queryForObject(
        "SELECT id FROM tournament_matches WHERE tournament_id = ? AND round = ? AND position = ?",
        Long.class,
        tournament,
        round,
        position);
  }

  protected <T> T columnOf(long match, String column, Class<T> type) {
    return jdbc.queryForObject(
        "SELECT " + column + " FROM tournament_matches WHERE id = ?", type, match);
  }

  /** The token of the match's first or second player. */
  protected String playerOf(long match, int number) {
    long userId = columnOf(match, "player" + number + "_id", Long.class);
    return players.stream().filter(token -> id(token) == userId).findFirst().orElseThrow();
  }

  protected MvcTestResult result(String token, long tournament, long match, String sets) {
    return send(
        "POST",
        token,
        "/api/tournaments/" + tournament + "/matches/" + match + "/result",
        "{\"sets\": " + sets + "}");
  }

  protected MvcTestResult onMatch(
      String token, long tournament, long match, String action, String json) {
    return send(
        "POST", token, "/api/tournaments/" + tournament + "/matches/" + match + "/" + action, json);
  }

  protected MvcTestResult walkover(long tournament, long match, long winnerId) {
    return onMatch(admin, tournament, match, "walkover", "{\"winnerId\": " + winnerId + "}");
  }

  protected MvcTestResult confirm(String token, long matchId) {
    return send("POST", token, "/api/matches/" + matchId + "/confirm", null);
  }

  /** The second player enters a straight-sets win for themselves and the first confirms it. */
  protected void playSecondWins(long tournament, long match) {
    String first = playerOf(match, 1);
    MvcTestResult entered = result(playerOf(match, 2), tournament, match, STRAIGHT_SETS);
    assertThat(entered).hasStatus(201);
    assertThat(confirm(first, ResultFixture.idOf(entered))).hasStatusOk();
  }

  protected String statusOf(long tournament) {
    return jdbc.queryForObject(
        "SELECT status FROM tournaments WHERE id = ?", String.class, tournament);
  }
}
