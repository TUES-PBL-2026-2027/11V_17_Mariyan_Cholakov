package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.web.ResultFixture;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Three signed-in players and calls for posting a game, shared by the small game endpoints. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
abstract class GameApiTestBase {

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;
  ResultFixture fixture;

  String ivan;
  String maria;
  String petar;

  @BeforeEach
  void setUpPlayers() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  /** A singles game of the author's three days ahead, in the group or open to the city. */
  long postGame(String author, Long groupId) {
    Instant startsAt = Instant.now().plus(Duration.ofDays(3)).truncatedTo(ChronoUnit.SECONDS);
    Long club = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "format": "SINGLES", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0, "groupId": %s}
        """
            .formatted(club, startsAt, startsAt.plus(Duration.ofHours(1)), groupId);
    MvcTestResult created = fixture.send("POST", author, "/api/games", body);
    assertThat(created).hasStatus(201);
    return ResultFixture.idOf(created);
  }

  String shareCodeOf(long gameId) {
    return jdbc.queryForObject(
        "SELECT share_code FROM game_posts WHERE id = ?", String.class, gameId);
  }

  MvcTestResult getByCode(String token, String shareCode) {
    return fixture.send("GET", token, "/api/games/by-code/" + shareCode, null);
  }
}
