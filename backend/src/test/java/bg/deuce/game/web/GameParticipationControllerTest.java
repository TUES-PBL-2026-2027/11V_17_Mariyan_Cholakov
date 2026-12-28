package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.game.domain.GameFullException;
import bg.deuce.game.domain.GameNotFoundException;
import bg.deuce.game.domain.OverlappingGameException;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.json.JsonPathValueAssert;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class GameParticipationControllerTest {

  private static final long UNKNOWN_ID = 999_999L;

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  private final Instant baseTime = Instant.now().truncatedTo(ChronoUnit.SECONDS);
  private int gamesCreated;

  private String ivan;
  private String maria;
  private String petar;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void everyEndpoint_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/games/1/join").exchange()).hasStatus(401);
    assertThat(mvc.delete().uri("/api/games/1/join").exchange()).hasStatus(401);
    assertThat(mvc.post().uri("/api/games/1/cancel").exchange()).hasStatus(401);
  }

  @Test
  void everyEndpoint_unknownGame_returnsNotFound() {
    assertThat(join(maria, UNKNOWN_ID)).hasStatus(404);
    assertThat(leave(maria, UNKNOWN_ID)).hasStatus(404);
    assertThat(cancel(maria, UNKNOWN_ID)).hasStatus(404);
  }

  @Test
  void join_lastSpot_returnsFullGameAndRefusesTheNextPlayer() {
    long id = createGame("SINGLES", null);

    MvcTestResult joined = join(maria, id);

    assertThat(joined).hasStatusOk();
    assertThat(joined).bodyJson().extractingPath("$.status").isEqualTo("FULL");
    assertThat(joined).bodyJson().extractingPath("$.freeSpots").isEqualTo(0);
    assertThat(joined)
        .bodyJson()
        .extractingPath("$.participants[*].displayName")
        .asArray()
        .containsExactly("Ivan", "Maria");
    MvcTestResult refused = join(petar, id);
    assertThat(refused).hasStatus(409);
    assertThat(refused)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new GameFullException().getMessage());
  }

  @Test
  void join_twiceOrAsAuthor_returnsConflict() {
    long id = createGame("DOUBLES", null);
    assertThat(join(maria, id)).hasStatusOk();

    assertThat(join(maria, id)).hasStatus(409);
    assertThat(join(ivan, id)).hasStatus(409);
    assertThat(rows(id)).isEqualTo(2);
  }

  @Test
  void leave_fullGame_freesTheSpotAndKeepsTheRow() {
    long id = createGame("SINGLES", null);
    join(maria, id);

    MvcTestResult left = leave(maria, id);

    assertThat(left).hasStatusOk();
    assertThat(left).bodyJson().extractingPath("$.status").isEqualTo("OPEN");
    assertThat(left).bodyJson().extractingPath("$.freeSpots").isEqualTo(1);
    assertThat(rows(id)).isEqualTo(2);
    assertThat(leftRows(id)).isEqualTo(1);
    assertThat(statusInDatabase(id)).isEqualTo("OPEN");
    assertThat(join(petar, id)).hasStatusOk();
    assertThat(join(maria, id)).hasStatus(409);
  }

  @Test
  void join_afterLeaving_reusesTheRow() {
    long id = createGame("SINGLES", null);
    join(maria, id);
    leave(maria, id);

    MvcTestResult rejoined = join(maria, id);

    assertThat(rejoined).hasStatusOk();
    assertThat(rejoined).bodyJson().extractingPath("$.status").isEqualTo("FULL");
    assertThat(rows(id)).isEqualTo(2);
    assertThat(leftRows(id)).isZero();
  }

  @Test
  void leave_whenNotInTheGameOrAsAuthor_returnsConflict() {
    long id = createGame("DOUBLES", null);

    assertThat(leave(maria, id)).hasStatus(409);
    assertThat(leave(ivan, id)).hasStatus(409);
    join(maria, id);
    leave(maria, id);
    assertThat(leave(maria, id)).hasStatus(409);
  }

  @Test
  void cancel_byTheAuthor_closesTheGame() {
    long id = createGame("DOUBLES", null);
    join(maria, id);

    MvcTestResult cancelled = cancel(ivan, id);

    assertThat(cancelled).hasStatusOk();
    assertThat(cancelled).bodyJson().extractingPath("$.status").isEqualTo("CANCELLED");
    assertThat(statusInDatabase(id)).isEqualTo("CANCELLED");
    assertThat(join(petar, id)).hasStatus(409);
    assertThat(leave(maria, id)).hasStatus(409);
    assertThat(cancel(ivan, id)).hasStatus(409);
  }

  @Test
  void cancel_bySomeoneElse_returnsForbidden() {
    long id = createGame("DOUBLES", null);
    join(maria, id);

    assertThat(cancel(maria, id)).hasStatus(403);
    assertThat(statusInDatabase(id)).isEqualTo("OPEN");
  }

  @Test
  void leaveAndCancel_shortlyBeforeTheStart_areAllowedAsOftenAsWanted() {
    long id = createGame("DOUBLES", null);
    join(maria, id);
    jdbc.update("UPDATE game_posts SET starts_at = now() + interval '1 hour' WHERE id = ?", id);

    assertThat(leave(maria, id)).hasStatusOk();
    assertThat(join(maria, id)).hasStatusOk();
    assertThat(leave(maria, id)).hasStatusOk();
    assertThat(join(petar, id)).hasStatusOk();
    assertThat(cancel(ivan, id)).hasStatusOk();
  }

  @Test
  void everyChange_onceStarted_returnsConflict() {
    long id = createGame("DOUBLES", null);
    join(maria, id);
    jdbc.update("UPDATE game_posts SET starts_at = now() - interval '1 hour' WHERE id = ?", id);

    assertThat(join(petar, id)).hasStatus(409);
    assertThat(leave(maria, id)).hasStatus(409);
    assertThat(cancel(ivan, id)).hasStatus(409);
  }

  @Test
  void groupGame_nonMember_getsTheSameNotFoundForEveryChange() {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    long id = createGame("DOUBLES", (long) idOf(group));

    for (MvcTestResult response : List.of(join(maria, id), leave(maria, id), cancel(maria, id))) {
      assertThat(response).hasStatus(404);
      assertThat(response)
          .bodyJson()
          .extractingPath("$.detail")
          .isEqualTo(new GameNotFoundException().getMessage());
    }
    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    send("POST", maria, "/api/groups/join/" + code, null);
    assertThat(join(maria, id)).hasStatusOk();
  }

  @Test
  void groupGame_playerRemovedFromTheGroup_canStillLeave() {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    MvcTestResult joined = send("POST", maria, "/api/groups/join/" + code, null);
    assertThat(joined).hasStatusOk();
    long id = createGame("DOUBLES", (long) idOf(group));
    assertThat(join(maria, id)).hasStatusOk();

    String members = "/api/groups/" + idOf(group) + "/members/";
    JsonPathValueAssert mariaId =
        assertThat(send("GET", maria, "/api/me", null)).bodyJson().extractingPath("$.id");
    assertThat(send("DELETE", ivan, members + mariaId.actual(), null)).hasStatus2xxSuccessful();

    assertThat(leave(maria, id)).hasStatusOk();
    assertThat(join(maria, id)).hasStatus(404);
  }

  @Test
  void groupGame_authorWhoLeftTheGroup_canStillCancel() {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    assertThat(send("POST", maria, "/api/groups/join/" + code, null)).hasStatusOk();
    long id = createAs(maria, "DOUBLES", (long) idOf(group));

    JsonPathValueAssert mariaId =
        assertThat(send("GET", maria, "/api/me", null)).bodyJson().extractingPath("$.id");
    String self = "/api/groups/" + idOf(group) + "/members/" + mariaId.actual();
    assertThat(send("DELETE", maria, self, null)).hasStatus2xxSuccessful();

    assertThat(cancel(maria, id)).hasStatusOk();
  }

  @Test
  void join_gameAtTheSameTimeAsAnother_returnsConflictUntilThatOneIsLeft() {
    long first = createAt(ivan, firstStart());
    long second = createAt(petar, firstStart().plus(Duration.ofMinutes(30)));
    assertThat(join(maria, first)).hasStatusOk();

    MvcTestResult refused = join(maria, second);

    assertThat(refused).hasStatus(409);
    assertThat(refused)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new OverlappingGameException().getMessage());
    assertThat(leave(maria, first)).hasStatusOk();
    assertThat(join(maria, second)).hasStatusOk();
  }

  @Test
  void create_overlappingOwnGame_returnsConflictUntilThatOneIsCancelled() {
    long first = createAt(ivan, firstStart());

    assertThat(post(ivan, "SINGLES", null, firstStart())).hasStatus(409);
    assertThat(cancel(ivan, first)).hasStatusOk();
    assertThat(post(ivan, "SINGLES", null, firstStart())).hasStatus(201);
  }

  @Test
  void create_gameStartingAsAnotherEnds_isAllowed() {
    createAt(ivan, firstStart());

    assertThat(post(ivan, "SINGLES", null, firstStart().plus(Duration.ofHours(1)))).hasStatus(201);
  }

  @Test
  void createAndJoin_withoutProfile_areRefused() {
    long id = createAt(ivan, firstStart());
    String newcomer = new AuthTestSupport(mvc).registerAndLogin("new@example.com", "New");

    assertThat(join(newcomer, id)).hasStatus(404);
    assertThat(post(newcomer, "SINGLES", null, firstStart())).hasStatus(404);
  }

  @Test
  void join_twoOverlappingGamesAtOnce_onlyOneSucceeds()
      throws InterruptedException, ExecutionException {
    List<Long> ids = List.of(createAt(ivan, firstStart()), createAt(petar, firstStart()));
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      List<Future<Integer>> results = new ArrayList<>();
      for (long id : ids) {
        results.add(
            pool.submit(() -> {
              start.await();
              return join(maria, id).getResponse().getStatus();
            }));
      }
      start.countDown();

      assertThat(List.of(results.get(0).get(), results.get(1).get()))
          .containsExactlyInAnyOrder(200, 409);
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void join_twoPlayersForTheLastSpotAtTheSameTime_exactlyOneGetsIt()
      throws InterruptedException, ExecutionException {
    long id = createGame("SINGLES", null);
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      List<Future<Integer>> results = new ArrayList<>();
      for (String player : List.of(maria, petar)) {
        results.add(
            pool.submit(() -> {
              start.await();
              return join(player, id).getResponse().getStatus();
            }));
      }
      start.countDown();

      List<Integer> statuses = List.of(results.get(0).get(), results.get(1).get());

      assertThat(statuses).containsExactlyInAnyOrder(200, 409);
      assertThat(rows(id)).isEqualTo(2);
    } finally {
      pool.shutdownNow();
    }
  }

  private long createGame(String format, Long groupId) {
    return createAs(ivan, format, groupId);
  }

  private long createAs(String author, String format, Long groupId) {
    // Each game gets its own time, so one player can post several.
    Instant start = firstStart().plus(Duration.ofHours(2 * gamesCreated++));
    MvcTestResult created = post(author, format, groupId, start);
    assertThat(created).hasStatus(201);
    return idOf(created);
  }

  private long createAt(String author, Instant start) {
    MvcTestResult created = post(author, "SINGLES", null, start);
    assertThat(created).hasStatus(201);
    return idOf(created);
  }

  private Instant firstStart() {
    return baseTime.plus(Duration.ofDays(2));
  }

  private MvcTestResult post(String author, String format, Long groupId, Instant start) {
    Long club = jdbc.queryForObject("SELECT min(id) FROM clubs", Long.class);
    String body =
        """
        {"clubId": %d, "groupId": %s, "format": "%s", "startsAt": "%s", "endsAt": "%s",
         "levelMin": 3.0, "levelMax": 4.0}
        """
            .formatted(club, groupId, format, start, start.plus(Duration.ofHours(1)));
    return send("POST", author, "/api/games", body);
  }

  private MvcTestResult join(String token, long id) {
    return send("POST", token, "/api/games/" + id + "/join", null);
  }

  private MvcTestResult leave(String token, long id) {
    return send("DELETE", token, "/api/games/" + id + "/join", null);
  }

  private MvcTestResult cancel(String token, long id) {
    return send("POST", token, "/api/games/" + id + "/cancel", null);
  }

  private MvcTestResult send(String method, String token, String uri, String json) {
    MockMvcTester.MockMvcRequestBuilder request =
        mvc.method(HttpMethod.valueOf(method)).uri(uri).header("Authorization", token);
    if (json != null) {
      request.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return request.exchange();
  }

  private int rows(long gameId) {
    return count("SELECT count(*) FROM game_participants WHERE game_post_id = ?", gameId);
  }

  private int leftRows(long gameId) {
    return count(
        "SELECT count(*) FROM game_participants WHERE game_post_id = ? AND left_at IS NOT NULL",
        gameId);
  }

  private int count(String sql, long gameId) {
    return jdbc.queryForObject(sql, Integer.class, gameId);
  }

  private String statusInDatabase(long gameId) {
    return jdbc.queryForObject("SELECT status FROM game_posts WHERE id = ?", String.class, gameId);
  }

  private static int idOf(MvcTestResult created) {
    return (Integer) assertThat(created).bodyJson().extractingPath("$.id").actual();
  }

  @Test
  void deleteGroup_cancelsItsUpcomingGamesAndClosesTheGroup() {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    assertThat(send("POST", maria, "/api/groups/join/" + code, null)).hasStatusOk();
    long id = createAs(maria, "DOUBLES", (long) idOf(group));
    String uri = "/api/groups/" + idOf(group);

    assertThat(send("DELETE", maria, uri, null)).hasStatus(403);
    assertThat(send("DELETE", petar, uri, null)).hasStatus(404);
    assertThat(send("DELETE", ivan, uri, null)).hasStatus(204);

    assertThat(send("GET", ivan, uri, null)).hasStatus(404);
    assertThat(send("POST", petar, "/api/groups/join/" + code, null)).hasStatus(404);
    assertThat(send("GET", maria, "/api/games/" + id, null))
        .bodyJson()
        .extractingPath("$.status")
        .isEqualTo("CANCELLED");
    assertThat(send("GET", petar, "/api/games/" + id, null)).hasStatus(404);
  }

  @Test
  void replaceInviteCode_oldCodeStopsWorking() {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    Object oldCode = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    assertThat(send("POST", maria, "/api/groups/join/" + oldCode, null)).hasStatusOk();
    String uri = "/api/groups/" + idOf(group) + "/invite-code";
    assertThat(send("POST", maria, uri, null)).hasStatus(403);

    MvcTestResult replaced = send("POST", ivan, uri, null);

    assertThat(replaced).hasStatusOk();
    Object newCode = assertThat(replaced).bodyJson().extractingPath("$.inviteCode").actual();
    assertThat(newCode).isNotEqualTo(oldCode);
    assertThat(send("POST", petar, "/api/groups/join/" + oldCode, null)).hasStatus(404);
    assertThat(send("POST", petar, "/api/groups/join/" + newCode, null)).hasStatusOk();
  }
}
