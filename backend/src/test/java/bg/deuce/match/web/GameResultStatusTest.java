package bg.deuce.match.web;

import static bg.deuce.match.web.ResultFixture.STRAIGHT_SETS;
import static bg.deuce.match.web.ResultFixture.idOf;
import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** What a player of a game is told about its result. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class GameResultStatusTest {

  private static final Duration STARTED = Duration.ofHours(2);

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  private ResultFixture fixture;
  private String ivan;
  private String maria;
  private String outsider;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    outsider = auth.registerPlayer("outsider@example.com", "Outsider", district);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void gameResult_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/games/1/result").exchange()).hasStatus(401);
  }

  @Test
  void gameResult_startedGame_canBeEntered() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);

    expectStatus(maria, game, null, true);
  }

  @Test
  void gameResult_gameStillToCome_cannotBeEntered() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    fixture.moveStart(game, Instant.now().plus(STARTED));

    expectStatus(ivan, game, null, false);
  }

  @Test
  void gameResult_missingAPlayer_cannotBeEntered() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED);

    expectStatus(ivan, game, null, false);
  }

  @Test
  void gameResult_alreadyEntered_namesTheMatchForBothPlayers() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    int match = (int) idOf(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS));

    expectStatus(ivan, game, match, false);
    expectStatus(maria, game, match, false);
  }

  @Test
  void gameResult_someoneNotInTheGame_getsNotFound() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);

    assertThat(read(outsider, game)).hasStatus(404);
    assertThat(read(ivan, game + 1)).hasStatus(404);
  }

  private MvcTestResult read(String token, long game) {
    return fixture.send("GET", token, "/api/games/" + game + "/result", null);
  }

  private void expectStatus(String token, long game, Integer matchId, boolean canEnter) {
    MvcTestResult response = read(token, game);
    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.matchId").isEqualTo(matchId);
    assertThat(response).bodyJson().extractingPath("$.canEnterResult").isEqualTo(canEnter);
  }
}
