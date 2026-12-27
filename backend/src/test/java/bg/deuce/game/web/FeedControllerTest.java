package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.Paging;
import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.user.domain.ProfileNotFoundException;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
class FeedControllerTest {

  private static final String DISTRICT = "Средец";
  private static final String NEAR_CLUB = "Test club 4 km";
  private static final String FAR_CLUB = "Test club 6 km";

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private final Instant start =
      Instant.now().plus(Duration.ofDays(2)).truncatedTo(ChronoUnit.SECONDS);

  private String ivan;
  private String maria;
  private long nearClub;
  private long farClub;

  @BeforeEach
  void setUp() {
    cleanUp();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerAndLogin("ivan@example.com", "Ivan");
    maria = auth.registerAndLogin("maria@example.com", "Maria");
    createProfile(ivan);
    createProfile(maria);
    nearClub = clubAt(NEAR_CLUB, 4_000);
    farClub = clubAt(FAR_CLUB, 6_000);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
    jdbc.update("DELETE FROM clubs WHERE name IN (?, ?)", NEAR_CLUB, FAR_CLUB);
  }

  @Test
  void feed_withoutDistance_listsTheWholeCity() {
    // Farther than any club of Sofia is from any district.
    jdbc.update(
        "UPDATE clubs SET location = ST_Project(location, 25000, radians(90)) WHERE id = ?",
        farClub);
    int near = createGame(ivan, nearClub, start);
    int far = createGame(ivan, farClub, start.plus(Duration.ofHours(2)));

    assertIds(feed(maria), near, far);
  }

  @Test
  void feed_maxDistanceKm_listsGameFourKilometresAwayButNotSix() {
    int near = createGame(ivan, nearClub, start);
    createGame(ivan, farClub, start.plus(Duration.ofHours(2)));

    MvcTestResult response = feed(maria, "maxDistanceKm", "5");

    assertThat(response).hasStatusOk();
    assertIds(response, near);
    assertThat(response).bodyJson().extractingPath("$.items[0].clubId").isEqualTo((int) nearClub);
    assertThat(response).bodyJson().extractingPath("$.items[0].clubName").isEqualTo(NEAR_CLUB);
    assertThat(response).bodyJson().extractingPath("$.items[0].format").isEqualTo("SINGLES");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[0].startsAt")
        .isEqualTo(start.toString());
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[0].endsAt")
        .isEqualTo(start.plus(Duration.ofHours(1)).toString());
    assertThat(response).bodyJson().extractingPath("$.items[0].levelMin").isEqualTo(3.0);
    assertThat(response).bodyJson().extractingPath("$.items[0].levelMax").isEqualTo(4.0);
    assertThat(response).bodyJson().extractingPath("$.items[0].freeSpots").isEqualTo(1);
    assertThat(response).bodyJson().extractingPath("$.items[0].capacity").isEqualTo(2);
    assertThat(response).bodyJson().extractingPath("$.items[0].groupId").isNull();
    assertThat(response).bodyJson().extractingPath("$.items[0].courtBooked").isEqualTo(false);
    assertThat(response).bodyJson().extractingPath("$.items[0].distanceKm").isEqualTo(4.0);
  }

  @Test
  void feed_hidesCancelledFullAndStartedGames() {
    int open = createGame(ivan, nearClub, start);
    int cancelled = createGame(ivan, nearClub, start.plus(Duration.ofHours(2)));
    post(ivan, "/api/games/" + cancelled + "/cancel");
    int full = createGame(ivan, nearClub, start.plus(Duration.ofHours(4)));
    post(maria, "/api/games/" + full + "/join");
    int past = createGame(ivan, nearClub, start.plus(Duration.ofHours(6)));
    jdbc.update(
        "UPDATE game_posts SET starts_at = now() - interval '1 hour', ends_at = now() WHERE id = ?",
        past);

    assertIds(feed(maria), open);
  }

  @Test
  void feed_showsGroupGamesToMembersOnly() {
    MvcTestResult group = createGroup(ivan);
    int groupId = idOf(group);
    int cityGame = createGame(ivan, nearClub, start);
    int groupGame = createGame(ivan, nearClub, start.plus(Duration.ofHours(2)), 3.0, 4.0, groupId);

    assertIds(feed(maria), cityGame);
    MvcTestResult refused = feed(maria, "groupId", String.valueOf(groupId));
    assertThat(refused).hasStatus(404);
    assertThat(refused)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new GroupNotFoundException().getMessage());

    Object code = assertThat(group).bodyJson().extractingPath("$.inviteCode").actual();
    post(maria, "/api/groups/join/" + code);

    assertIds(feed(maria), cityGame, groupGame);
    assertIds(feed(maria, "groupId", String.valueOf(groupId)), groupGame);
  }

  @Test
  void feed_keepsGamesWhoseLevelRangeOverlaps() {
    int low = createGame(ivan, nearClub, start, 2.5, 3.0, null);
    int high = createGame(ivan, nearClub, start.plus(Duration.ofHours(2)), 4.0, 5.0, null);

    assertIds(feed(maria, "levelMin", "3.0", "levelMax", "3.5"), low);
    assertIds(feed(maria, "levelMin", "3.5"), high);
    assertIds(feed(maria, "levelMax", "3.5"), low);
    assertIds(feed(maria, "levelMin", "3.0", "levelMax", "4.0"), low, high);
  }

  @Test
  void feed_minReliability_hidesGamesOfLessReliableAuthors() {
    int game = createGame(ivan, nearClub, start);
    setReliability(ivan, 80);

    assertIds(feed(maria, "minReliability", "80"), game);
    assertIds(feed(maria, "minReliability", "81"));
    assertIds(feed(maria, "minReliability", "0"), game);
    assertIds(feed(maria), game);
  }

  @Test
  void feed_minReliability_judgesTheAuthorNotThePlayersInTheGame() {
    int game = createGame(ivan, nearClub, start);
    setReliability(maria, 10);

    assertIds(feed(maria, "minReliability", "100"), game);
  }

  @Test
  void feed_filtersByStartTimeWithBothEndsIncluded() {
    int first = createGame(ivan, nearClub, start);
    int second = createGame(ivan, nearClub, start.plus(Duration.ofDays(1)));

    assertIds(feed(maria, "from", start.plusSeconds(1).toString()), second);
    assertIds(feed(maria, "to", start.toString()), first);
    assertIds(feed(maria, "near", "me", "from", start.toString()), first, second);
  }

  @Test
  void feed_isSortedByStartThenIdAndPaged() {
    int later = createGame(ivan, nearClub, start.plus(Duration.ofHours(2)));
    int soonA = createGame(ivan, nearClub, start);
    int soonB = createGame(maria, nearClub, start);

    MvcTestResult first = feed(maria, "size", "2");
    MvcTestResult second = feed(maria, "size", "2", "page", "1");

    assertIds(first, soonA, soonB);
    assertThat(first).bodyJson().extractingPath("$.hasNext").isEqualTo(true);
    assertIds(second, later);
    assertThat(second).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
    assertThat(second).bodyJson().extractingPath("$.page").isEqualTo(1);
    assertThat(second).bodyJson().extractingPath("$.size").isEqualTo(2);
    MvcTestResult beyond = feed(maria, "page", String.valueOf(Paging.MAX_PAGE), "size", "50");
    assertThat(beyond).hasStatusOk();
    assertIds(beyond);
  }

  @ParameterizedTest
  @CsvSource({
    "near, sofia",
    "levelMin, 3.3",
    "levelMin, abc",
    "levelMin, 1e999999999",
    "levelMax, 5.5",
    "from, tomorrow",
    "from, +1000000-01-01T10:00:00Z",
    "to, -1000000-01-01T10:00:00Z",
    "to, 999999999999999999999",
    "groupId, abc",
    "minReliability, -1",
    "minReliability, 101",
    "minReliability, abc",
    "maxDistanceKm, 0",
    "maxDistanceKm, 101",
    "maxDistanceKm, abc",
    "page, -1",
    "page, 99999999999",
    "size, 0",
    "size, 51"
  })
  void feed_badParameter_returnsBadRequest(String name, String value) {
    assertThat(feed(maria, name, value)).hasStatus(400);
  }

  @Test
  void feed_withoutProfile_returnsProfileNotFound() {
    String petar = new AuthTestSupport(mvc).registerAndLogin("petar@example.com", "Petar");

    MvcTestResult response = feed(petar);

    assertThat(response).hasStatus(404);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo(new ProfileNotFoundException().getMessage());
  }

  @Test
  void feed_joined_isTrueForAParticipantAndFalseForOthersAndAfterLeaving() {
    int game = createGame(ivan, nearClub, start);
    // A singles game would be full, and so out of the feed, once Maria joins.
    jdbc.update("UPDATE game_posts SET format = 'DOUBLES' WHERE id = ?", game);

    assertThat(feed(ivan)).bodyJson().extractingPath("$.items[0].joined").isEqualTo(true);
    assertThat(feed(maria)).bodyJson().extractingPath("$.items[0].joined").isEqualTo(false);

    post(maria, "/api/games/" + game + "/join");
    assertThat(feed(maria)).bodyJson().extractingPath("$.items[0].joined").isEqualTo(true);

    assertThat(
            mvc.delete()
                .uri("/api/games/" + game + "/join")
                .header("Authorization", maria)
                .exchange())
        .hasStatusOk();
    assertThat(feed(maria)).bodyJson().extractingPath("$.items[0].joined").isEqualTo(false);
  }

  @Test
  void feed_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/games").exchange()).hasStatus(401);
  }

  private void setReliability(String token, int score) {
    Object id =
        assertThat(mvc.get().uri("/api/me").header("Authorization", token))
            .bodyJson()
            .extractingPath("$.id")
            .actual();
    jdbc.update("UPDATE player_profiles SET reliability = ? WHERE user_id = ?", score, id);
  }

  private long clubAt(String name, int metersFromDistrictCentre) {
    return jdbc.queryForObject(
        """
        INSERT INTO clubs (name, address, location)
        SELECT ?, 'Test street', ST_Project(centre, ?, radians(90))
        FROM districts WHERE name = ?
        RETURNING id
        """,
        Long.class,
        name,
        metersFromDistrictCentre,
        DISTRICT);
  }

  private void createProfile(String token) {
    Long districtId =
        jdbc.queryForObject("SELECT id FROM districts WHERE name = ?", Long.class, DISTRICT);
    MvcTestResult response =
        mvc.put()
            .uri("/api/me/profile")
            .header("Authorization", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(
                "{\"ntrp\": 3.5, \"birthYear\": 1990, \"districtId\": %d}".formatted(districtId))
            .exchange();
    assertThat(response).hasStatusOk();
  }

  private int createGame(String token, long clubId, Instant startsAt) {
    return createGame(token, clubId, startsAt, 3.0, 4.0, null);
  }

  private int createGame(
      String token, long clubId, Instant startsAt, double min, double max, Integer groupId) {
    String body =
        """
        {"clubId": %d, "format": "SINGLES", "startsAt": "%s", "endsAt": "%s",
         "levelMin": %s, "levelMax": %s, "groupId": %s}
        """
            .formatted(clubId, startsAt, startsAt.plus(Duration.ofHours(1)), min, max, groupId);
    MvcTestResult response =
        mvc.post()
            .uri("/api/games")
            .header("Authorization", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body)
            .exchange();
    assertThat(response).hasStatus(201);
    return idOf(response);
  }

  private MvcTestResult createGroup(String token) {
    return mvc.post()
        .uri("/api/groups")
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"name\": \"Club\"}")
        .exchange();
  }

  private void post(String token, String uri) {
    assertThat(mvc.post().uri(uri).header("Authorization", token).exchange()).hasStatusOk();
  }

  /** Parameters come as name, value pairs. */
  private MvcTestResult feed(String token, String... parameters) {
    MockMvcTester.MockMvcRequestBuilder request =
        mvc.get().uri("/api/games").header("Authorization", token);
    for (int i = 0; i < parameters.length; i += 2) {
      request.param(parameters[i], parameters[i + 1]);
    }
    return request.exchange();
  }

  private static void assertIds(MvcTestResult response, Integer... ids) {
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactlyElementsOf(List.of(ids));
  }

  private static int idOf(MvcTestResult created) {
    Map<?, ?> body = (Map<?, ?>) assertThat(created).bodyJson().extractingPath("$").actual();
    return (Integer) body.get("id");
  }
}
