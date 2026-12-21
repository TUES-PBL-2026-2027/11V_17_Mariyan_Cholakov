package bg.deuce.match.web;

import static bg.deuce.match.web.ResultFixture.STRAIGHT_SETS;
import static bg.deuce.match.web.ResultFixture.idOf;
import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.domain.ResultAlreadyEnteredException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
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
class GameResultControllerTest {

  private static final Duration STARTED = Duration.ofHours(2);

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  private ResultFixture fixture;

  private String ivan;
  private String maria;
  private String petar;
  private String dana;
  private String outsider;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    dana = auth.registerPlayer("dana@example.com", "Dana", district);
    outsider = auth.registerPlayer("outsider@example.com", "Outsider", district);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void enterResult_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/games/1/result").exchange()).hasStatus(401);
  }

  @Test
  void enterResult_singles_createsAMatchAwaitingTheOpponent() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    var before = Instant.now();

    MvcTestResult response = fixture.enterResult(maria, game, "null", STRAIGHT_SETS);

    assertThat(response).hasStatus(201);
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.source").isEqualTo("GAME");
    json.extractingPath("$.format").isEqualTo("SINGLES");
    json.extractingPath("$.status").isEqualTo("AWAITING_CONFIRMATION");
    json.extractingPath("$.gamePostId").isEqualTo((int) game);
    json.extractingPath("$.enteredBy").isEqualTo((int) fixture.userId(maria));
    json.extractingPath("$.winnerSide").isEqualTo(1);
    json.extractingPath("$.side1[*].displayName").asArray().containsExactly("Maria");
    json.extractingPath("$.side2[*].displayName").asArray().containsExactly("Ivan");
    json.extractingPath("$.sets[0].games1").isEqualTo(6);
    json.extractingPath("$.sets[1].games2").isEqualTo(3);
    json.extractingPath("$.canAnswer").isEqualTo(false);
    Instant deadline =
        Instant.parse(
            (String) assertThat(response).bodyJson().extractingPath("$.confirmDeadline").actual());
    assertThat(deadline)
        .isBetween(before.plus(Duration.ofHours(48)), Instant.now().plus(Duration.ofHours(48)));
    assertThat(fixture.send("GET", ivan, "/api/matches/" + idOf(response), null))
        .bodyJson()
        .extractingPath("$.canAnswer")
        .isEqualTo(true);
  }

  @Test
  void enterResult_matchTiebreakAndTiebreakSets_areKept() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    String sets =
        """
        [{"games1": 6, "games2": 7, "tiebreak1": 5, "tiebreak2": 7},
         {"games1": 6, "games2": 4},
         {"tiebreak1": 10, "tiebreak2": 8, "matchTiebreak": true}]
        """;

    MvcTestResult response = fixture.enterResult(ivan, game, "null", sets);

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.sets[2].matchTiebreak").isEqualTo(true);
    assertThat(response).bodyJson().extractingPath("$.sets[0].tiebreak2").isEqualTo(7);
    assertThat(response).bodyJson().extractingPath("$.winnerSide").isEqualTo(1);
  }

  @Test
  void enterResult_doublesWithPartner_putsThePartnerOnTheCallersSide() {
    long game = fixture.startedGame(ivan, "DOUBLES", STARTED, maria, petar, dana);

    MvcTestResult response =
        fixture.enterResult(ivan, game, String.valueOf(fixture.userId(petar)), STRAIGHT_SETS);

    assertThat(response).hasStatus(201);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.side1[*].displayName")
        .asArray()
        .containsExactlyInAnyOrder("Ivan", "Petar");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.side2[*].displayName")
        .asArray()
        .containsExactlyInAnyOrder("Maria", "Dana");
    assertThat(response).bodyJson().extractingPath("$.format").isEqualTo("DOUBLES");
  }

  @Test
  void enterResult_doublesWithoutPartner_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "DOUBLES", STARTED, maria, petar, dana);

    assertThat(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS)).hasStatus(400);
    assertThat(matchCount()).isZero();
  }

  @Test
  void enterResult_singlesWithPartner_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);

    MvcTestResult response =
        fixture.enterResult(ivan, game, String.valueOf(fixture.userId(maria)), STRAIGHT_SETS);

    assertThat(response).hasStatus(400);
  }

  @Test
  void enterResult_partnerNotInTheGame_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "DOUBLES", STARTED, maria, petar, dana);

    MvcTestResult response =
        fixture.enterResult(ivan, game, String.valueOf(fixture.userId(outsider)), STRAIGHT_SETS);

    assertThat(response).hasStatus(400);
  }

  @Test
  void enterResult_partnerIsTheCaller_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "DOUBLES", STARTED, maria, petar, dana);

    MvcTestResult response =
        fixture.enterResult(ivan, game, String.valueOf(fixture.userId(ivan)), STRAIGHT_SETS);

    assertThat(response).hasStatus(400);
  }

  @Test
  void enterResult_byANonParticipant_returnsNotFound() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);

    assertThat(fixture.enterResult(outsider, game, "null", STRAIGHT_SETS)).hasStatus(404);
    assertThat(fixture.enterResult(ivan, 999_999L, "null", STRAIGHT_SETS)).hasStatus(404);
  }

  @Test
  void enterResult_byAPlayerWhoLeft_returnsNotFound() {
    long game = fixture.startedGame(ivan, "DOUBLES", STARTED, maria);
    jdbc.update(
        "UPDATE game_participants SET left_at = now() WHERE game_post_id = ?" + " AND user_id = ?",
        game,
        fixture.userId(maria));

    assertThat(fixture.enterResult(maria, game, "null", STRAIGHT_SETS)).hasStatus(404);
  }

  @Test
  void enterResult_beforeTheGameStarted_returnsConflict() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    fixture.moveStart(game, Instant.now().plus(Duration.ofHours(1)));

    MvcTestResult response = fixture.enterResult(ivan, game, "null", STRAIGHT_SETS);

    assertThat(response).hasStatus(409);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("A result can be entered once the game has started");
  }

  @Test
  void enterResult_afterTheSevenDayWindow_returnsConflict() {
    long game = fixture.startedGame(ivan, "SINGLES", Duration.ofDays(7).plusMinutes(1), maria);

    assertThat(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS)).hasStatus(409);
  }

  @Test
  void enterResult_justInsideTheSevenDayWindow_isAccepted() {
    long game = fixture.startedGame(ivan, "SINGLES", Duration.ofDays(7).minusMinutes(5), maria);

    assertThat(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS)).hasStatus(201);
  }

  @Test
  void enterResult_cancelledGame_returnsConflict() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    jdbc.update("UPDATE game_posts SET status = 'CANCELLED' WHERE id = ?", game);

    assertThat(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS)).hasStatus(409);
  }

  @Test
  void enterResult_notEnoughPlayers_returnsConflict() {
    long singles = fixture.startedGame(ivan, "SINGLES", STARTED);
    long doubles = fixture.startedGame(ivan, "DOUBLES", STARTED, maria, petar);

    assertThat(fixture.enterResult(ivan, singles, "null", STRAIGHT_SETS)).hasStatus(409);
    MvcTestResult response =
        fixture.enterResult(ivan, doubles, String.valueOf(fixture.userId(maria)), STRAIGHT_SETS);
    assertThat(response).hasStatus(409);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("The game does not have enough players");
  }

  @Test
  void enterResult_impossibleScore_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    var sets = "[{\"games1\": 6, \"games2\": 5}]";

    assertThat(fixture.enterResult(ivan, game, "null", sets)).hasStatus(400);
    assertThat(matchCount()).isZero();
  }

  @Test
  void enterResult_mixedOrMissingFields_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);

    assertThat(fixture.enterResult(ivan, game, "null", "[{\"games1\": 6}]")).hasStatus(400);
    assertThat(fixture.enterResult(ivan, game, "null", "[{}]")).hasStatus(400);
    String gamesInTiebreak =
        "[{\"games1\": 6, \"games2\": 4, \"tiebreak1\": 10, \"tiebreak2\": 8, \"matchTiebreak\": true}]";
    assertThat(fixture.enterResult(ivan, game, "null", gamesInTiebreak)).hasStatus(400);
  }

  @Test
  void enterResult_noSetsOrTooMany_returnsBadRequest() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    String four =
        "[{\"games1\":6,\"games2\":0},{\"games1\":0,\"games2\":6},{\"games1\":6,\"games2\":0},{\"games1\":0,\"games2\":6}]";

    assertThat(fixture.enterResult(ivan, game, "null", "[]")).hasStatus(400);
    assertThat(fixture.send("POST", ivan, "/api/games/" + game + "/result", "{}")).hasStatus(400);
    assertThat(fixture.enterResult(ivan, game, "null", four)).hasStatus(400);
  }

  @Test
  void enterResult_secondTime_returnsConflictAndKeepsTheFirst() {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    assertThat(fixture.enterResult(ivan, game, "null", STRAIGHT_SETS)).hasStatus(201);

    MvcTestResult again =
        fixture.enterResult(
            maria,
            game,
            "null",
            "[{\"games1\": 6, \"games2\": 0}, {\"games1\": 6, \"games2\": 0}]");

    assertThat(again).hasStatus(409);
    assertThat(again)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new ResultAlreadyEnteredException().getMessage());
    assertThat(matchCount()).isEqualTo(1);
  }

  @Test
  void enterResult_twoPlayersAtTheSameTime_oneCreatedOneConflict()
      throws InterruptedException, ExecutionException {
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      List<Future<Integer>> results = new ArrayList<>();
      for (String player : List.of(ivan, maria)) {
        results.add(
            pool.submit(() -> {
              start.await();
              return fixture
                  .enterResult(player, game, "null", STRAIGHT_SETS)
                  .getResponse()
                  .getStatus();
            }));
      }
      start.countDown();

      assertThat(List.of(results.get(0).get(), results.get(1).get()))
          .containsExactlyInAnyOrder(201, 409);
      assertThat(matchCount()).isEqualTo(1);
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void enterResult_groupGame_keepsTheGroup() {
    long group = fixture.createGroup(ivan);
    fixture.joinGroup(maria, group);
    long game = fixture.startedGame(ivan, "SINGLES", STARTED, maria);
    jdbc.update("UPDATE game_posts SET group_id = ? WHERE id = ?", group, game);

    MvcTestResult response = fixture.enterResult(ivan, game, "null", STRAIGHT_SETS);

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.groupId").isEqualTo((int) group);
  }

  private int matchCount() {
    return jdbc.queryForObject("SELECT count(*) FROM matches", Integer.class);
  }
}
