package bg.deuce.ranking.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.Paging;
import bg.deuce.ranking.domain.RankingRules;
import bg.deuce.rating.domain.Rating;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.assertj.core.api.ListAssert;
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
class RankingControllerTest {

  private static final int PROVISIONAL = Rating.PROVISIONAL_MATCHES - 1;
  private static final int SETTLED = Rating.PROVISIONAL_MATCHES;
  private static final int AGE_GROUP = 45;
  private static final int SMALL_PAGE = 2;
  private static final int WIDE_PAGE = 50;

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  @Autowired private Clock clock;

  private AuthTestSupport auth;
  private long district;
  private long otherDistrict;

  /** A registered player: the bearer token and the user id. */
  private record Player(String token, long id) {}

  @BeforeEach
  void setUp() {
    cleanUp();
    auth = new AuthTestSupport(mvc);
    district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    otherDistrict = jdbc.queryForObject("SELECT max(id) FROM districts", Long.class);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void rankings_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/rankings?scope=city").exchange()).hasStatus(401);
  }

  @Test
  void city_returnsEverySettledPlayerBestFirst() {
    Player ana = ranked("Ana", 1600);
    Player boris = ranked("Boris", 1700);
    Player vera = ranked("Vera", 1500);

    MvcTestResult response = get(ana, "scope=city");

    assertThat(response).hasStatusOk();
    names(response).containsExactly("Boris", "Ana", "Vera");
    positions(response).containsExactly(1, 2, 3);
    assertThat(response).bodyJson().extractingPath("$.entries[0].userId").isEqualTo((int) boris.id);
    assertThat(response).bodyJson().extractingPath("$.entries[2].userId").isEqualTo((int) vera.id);
  }

  @Test
  void city_leavesOutProvisionalPlayers() {
    Player ana = ranked("Ana", 1600);
    rate(register("Newcomer", district), 1900, PROVISIONAL);
    rate(register("Boundary", district), 1500, SETTLED);

    names(get(ana, "scope=city")).containsExactly("Ana", "Boundary");
  }

  @Test
  void district_returnsOnlyThePlayersOfThatDistrict() {
    Player ana = ranked("Ana", 1600);
    ranked("Boris", 1700, otherDistrict);

    names(get(ana, "scope=district&key=" + district)).containsExactly("Ana");
    names(get(ana, "scope=district&key=" + otherDistrict)).containsExactly("Boris");
  }

  @Test
  void age_returnsOnlyPlayersOldEnoughIncludingTheBoundaryYear() {
    int thisYear = LocalDate.now(clock.withZone(RankingRules.AGE_ZONE)).getYear();
    Player young = ranked("Young", 1800);
    bornIn(young, thisYear - AGE_GROUP + 1);
    bornIn(ranked("Exactly", 1700), thisYear - AGE_GROUP);
    bornIn(ranked("Older", 1600), thisYear - AGE_GROUP - 1);

    names(get(young, "scope=age&key=" + AGE_GROUP)).containsExactly("Exactly", "Older");
  }

  @Test
  void group_returnsOnlyItsMembers() {
    Player ana = ranked("Ana", 1600);
    Player boris = ranked("Boris", 1700);
    ranked("Outsider", 1800);
    long group = createGroup(ana);
    join(boris, group);

    names(get(ana, "scope=group&key=" + group)).containsExactly("Boris", "Ana");
  }

  @Test
  void ties_shareAPositionAndTheNextPlayerSkipsOne() {
    Player ana = ranked("Ana", 1600);
    ranked("Boris", 1600);
    ranked("Vera", 1500);

    MvcTestResult response = get(ana, "scope=city");

    names(response).containsExactly("Ana", "Boris", "Vera");
    positions(response).containsExactly(1, 1, 3);
  }

  @Test
  void me_isReturnedEvenWhenOutsideTheRequestedPage() {
    ranked("Ana", 1700);
    ranked("Boris", 1600);
    Player vera = ranked("Vera", 1500);

    MvcTestResult response = get(vera, "scope=city&size=1");

    names(response).containsExactly("Ana");
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.me.displayName").isEqualTo("Vera");
    json.extractingPath("$.me.position").isEqualTo(3);
  }

  @Test
  void me_isNullForAProvisionalCaller() {
    ranked("Ana", 1600);
    Player newcomer = rate(register("Newcomer", district), 1900, PROVISIONAL);

    MvcTestResult response = get(newcomer, "scope=city");

    names(response).containsExactly("Ana");
    assertThat(response).bodyJson().extractingPath("$.me").isNull();
  }

  @Test
  void me_isNullWhenTheCallerIsOutsideTheScope() {
    Player ana = ranked("Ana", 1600);
    ranked("Boris", 1700, otherDistrict);

    MvcTestResult response = get(ana, "scope=district&key=" + otherDistrict);

    names(response).containsExactly("Boris");
    assertThat(response).bodyJson().extractingPath("$.me").isNull();
  }

  @Test
  void paging_keepsTheOrderStableForEqualRatings() {
    Player first = ranked("Ana", 1600);
    ranked("Boris", 1600);
    ranked("Vera", 1600);
    ranked("Zoya", 1600);

    names(get(first, "scope=city&size=" + SMALL_PAGE + "&page=0")).containsExactly("Ana", "Boris");
    names(get(first, "scope=city&size=" + SMALL_PAGE + "&page=1")).containsExactly("Vera", "Zoya");
    assertThat(get(first, "scope=city&size=" + SMALL_PAGE + "&page=2"))
        .bodyJson()
        .extractingPath("$.entries")
        .asArray()
        .isEmpty();
  }

  @Test
  void paging_answersWithThePageAndSizeUsed() {
    Player ana = ranked("Ana", 1600);

    AbstractJsonContentAssert<?> json = assertThat(get(ana, "scope=city")).bodyJson();

    json.extractingPath("$.page").isEqualTo(0);
    json.extractingPath("$.size").isEqualTo(Paging.DEFAULT_SIZE);
  }

  @Test
  void unknownOrMissingScope_returnsBadRequest() {
    Player ana = ranked("Ana", 1600);

    assertThat(get(ana, "scope=planet")).hasStatus(400);
    assertThat(get(ana, "")).hasStatus(400);
  }

  @Test
  void keyedScopes_withMissingOrBadKey_returnBadRequest() {
    Player ana = ranked("Ana", 1600);

    assertThat(get(ana, "scope=district")).hasStatus(400);
    assertThat(get(ana, "scope=district&key=abc")).hasStatus(400);
    assertThat(get(ana, "scope=group")).hasStatus(400);
    assertThat(get(ana, "scope=group&key=abc")).hasStatus(400);
    assertThat(get(ana, "scope=age")).hasStatus(400);
    assertThat(get(ana, "scope=age&key=abc")).hasStatus(400);
  }

  @Test
  void age_withAnAgeThatIsNotOffered_returnsBadRequest() {
    Player ana = ranked("Ana", 1600);

    assertThat(get(ana, "scope=age&key=40")).hasStatus(400);
  }

  // DistrictNotFoundException is a 400 across the API: the id comes from the request, so the
  // request is wrong, not the URL.
  @Test
  void district_unknown_isRejectedByTheDistrictLookup() {
    Player ana = ranked("Ana", 1600);

    assertThat(get(ana, "scope=district&key=999999")).hasStatus(400);
  }

  @Test
  void group_whenTheCallerIsNotAMember_returnsNotFound() {
    Player ana = ranked("Ana", 1600);
    Player outsider = ranked("Outsider", 1500);
    long group = createGroup(ana);

    assertThat(get(outsider, "scope=group&key=" + group)).hasStatus(404);
    assertThat(get(outsider, "scope=group&key=999999")).hasStatus(404);
  }

  @Test
  void group_whenDeleted_returnsNotFoundEvenForItsFormerAdmin() {
    Player ana = ranked("Ana", 1600);
    long group = createGroup(ana);
    assertThat(
            mvc.delete().uri("/api/groups/" + group).header("Authorization", ana.token).exchange())
        .hasStatus(204);

    assertThat(get(ana, "scope=group&key=" + group)).hasStatus(404);
  }

  @Test
  void badPaging_returnsBadRequest() {
    Player ana = ranked("Ana", 1600);

    assertThat(get(ana, "scope=city&page=-1")).hasStatus(400);
    assertThat(get(ana, "scope=city&size=0")).hasStatus(400);
    assertThat(get(ana, "scope=city&size=" + (Paging.MAX_SIZE + 1))).hasStatus(400);
    assertThat(get(ana, "scope=city&page=abc")).hasStatus(400);
    assertThat(get(ana, "scope=city&size=" + WIDE_PAGE)).hasStatusOk();
  }

  private Player ranked(String name, double rating) {
    return ranked(name, rating, district);
  }

  private Player ranked(String name, double rating, long inDistrict) {
    return rate(register(name, inDistrict), rating, SETTLED);
  }

  private Player register(String name, long inDistrict) {
    String email = name.toLowerCase() + "@example.com";
    String token = auth.registerPlayer(email, name, inDistrict);
    long id = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    return new Player(token, id);
  }

  private Player rate(Player player, double rating, int ratedMatches) {
    jdbc.update(
        "UPDATE ratings SET rating = ?, rated_matches = ? WHERE user_id = ?",
        rating,
        ratedMatches,
        player.id);
    return player;
  }

  private void bornIn(Player player, int year) {
    jdbc.update("UPDATE player_profiles SET birth_year = ? WHERE user_id = ?", year, player.id);
  }

  private long createGroup(Player admin) {
    MvcTestResult created =
        mvc.post()
            .uri("/api/groups")
            .header("Authorization", admin.token)
            .contentType("application/json")
            .content("{\"name\": \"Club\"}")
            .exchange();
    assertThat(created).hasStatus(201);
    return ((Number) assertThat(created).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  private void join(Player player, long group) {
    String code =
        jdbc.queryForObject("SELECT invite_code FROM groups WHERE id = ?", String.class, group);
    assertThat(
            mvc.post()
                .uri("/api/groups/join/" + code)
                .header("Authorization", player.token)
                .exchange())
        .hasStatusOk();
  }

  private MvcTestResult get(Player caller, String query) {
    return mvc.get().uri("/api/rankings?" + query).header("Authorization", caller.token).exchange();
  }

  private static ListAssert<Object> names(MvcTestResult response) {
    return column(response, "$.entries[*].displayName");
  }

  private static ListAssert<Object> positions(MvcTestResult response) {
    return column(response, "$.entries[*].position");
  }

  private static ListAssert<Object> column(MvcTestResult response, String path) {
    List<?> values = (List<?>) assertThat(response).bodyJson().extractingPath(path).actual();
    return assertThat(new ArrayList<Object>(values));
  }
}
