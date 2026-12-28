package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.web.ResultFixture;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * A group with an admin and four players who are all members, plus calls for the flows that make
 * notifications. Notifications are written after the commit, so these go through the real HTTP
 * path.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
abstract class NotificationTestBase {

  static final String DIDNT_PLAY = "{\"reason\": \"DIDNT_PLAY\"}";
  static final String WRONG_SCORE_WITH_PROPOSAL =
      "{\"reason\": \"WRONG_SCORE\", \"proposedSets\":"
          + " [{\"games1\": 2, \"games2\": 6}, {\"games1\": 3, \"games2\": 6}]}";

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;
  ResultFixture fixture;

  String admin;
  String ivan;
  String maria;
  String petar;
  String dana;
  long group;

  @BeforeEach
  void setUpPlayers() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    admin = auth.registerPlayer("admin@example.com", "Admin", district);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    dana = auth.registerPlayer("dana@example.com", "Dana", district);
    group = fixture.createGroup(admin);
    for (String token : List.of(ivan, maria, petar, dana)) {
      fixture.joinGroup(token, group);
    }
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  /** A singles game of the author's in the future, so others may still join it. */
  long openGame(String author) {
    return openGame(author, null, Duration.ofDays(3));
  }

  /** As {@link #openGame(String)}, in the group (null: none), starting that far from now. */
  long openGame(String author, Long groupId, Duration ahead) {
    Instant startsAt = Instant.now().plus(ahead).truncatedTo(ChronoUnit.SECONDS);
    Long club = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "format": "SINGLES", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0, "groupId": %d}
        """
            .formatted(club, startsAt, startsAt.plus(Duration.ofHours(1)), groupId);
    MvcTestResult created = fixture.send("POST", author, "/api/games", body);
    assertThat(created).hasStatus(201);
    return ResultFixture.idOf(created);
  }

  MvcTestResult join(String token, long gameId) {
    return fixture.send("POST", token, "/api/games/" + gameId + "/join", null);
  }

  MvcTestResult leave(String token, long gameId) {
    return fixture.send("DELETE", token, "/api/games/" + gameId + "/join", null);
  }

  MvcTestResult cancel(String token, long gameId) {
    return fixture.send("POST", token, "/api/games/" + gameId + "/cancel", null);
  }

  /** The enterer enters the score of a game they played with the opponent; null group: no group. */
  long matchEnteredBy(String enterer, String opponent, Long groupId) {
    long game = fixture.startedGame(enterer, "SINGLES", Duration.ofHours(2), opponent);
    if (groupId != null) {
      jdbc.update("UPDATE game_posts SET group_id = ? WHERE id = ?", groupId, game);
    }
    MvcTestResult entered = fixture.enterResult(enterer, game, "null", ResultFixture.STRAIGHT_SETS);
    assertThat(entered).hasStatus(201);
    return ResultFixture.idOf(entered);
  }

  /** Ivan against Maria in the group, with another score proposed by Maria. */
  long disputedGroupMatch() {
    long match = matchEnteredBy(ivan, maria, group);
    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();
    return match;
  }

  MvcTestResult dispute(String token, long matchId, String json) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute", json);
  }

  MvcTestResult accept(String token, long matchId) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute/accept", null);
  }

  MvcTestResult reject(String token, long matchId) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute/reject", null);
  }

  /** The kinds of the player's notifications, oldest first. */
  List<String> kindsOf(String token) {
    return jdbc.queryForList(
        "SELECT kind FROM notifications WHERE user_id = ? ORDER BY id",
        String.class,
        fixture.userId(token));
  }

  int countOfKind(String kind) {
    return jdbc.queryForObject(
        "SELECT count(*) FROM notifications WHERE kind = ?", Integer.class, kind);
  }

  int totalNotifications() {
    return jdbc.queryForObject("SELECT count(*) FROM notifications", Integer.class);
  }
}
