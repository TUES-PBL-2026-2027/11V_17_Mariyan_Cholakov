package bg.deuce.match.web;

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
import org.springframework.test.json.AbstractJsonContentAssert;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class PastResultControllerTest {

  private static final Duration LONG_AGO = Duration.ofDays(30);

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  private ResultFixture fixture;

  private String admin;
  private String maria;
  private String petar;
  private String member;
  private String outsider;
  private long group;
  private String mariaId;
  private String petarId;

  @BeforeEach
  void setUp() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    cleanUp();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    admin = auth.registerPlayer("admin@example.com", "Admin", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    member = auth.registerPlayer("member@example.com", "Member", district);
    outsider = auth.registerPlayer("outsider@example.com", "Outsider", district);
    group = fixture.createGroup(admin);
    fixture.joinGroup(maria, group);
    fixture.joinGroup(petar, group);
    fixture.joinGroup(member, group);
    mariaId = String.valueOf(fixture.userId(maria));
    petarId = String.valueOf(fixture.userId(petar));
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void enterPastResult_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/groups/1/past-results").exchange()).hasStatus(401);
  }

  @Test
  void enterPastResult_byAnAdminWhoDoesNotPlay_createsAMatchOnlyTheLoserCanAnswer() {
    Instant playedAt = Instant.now().minus(LONG_AGO);

    MvcTestResult response =
        fixture.enterPastResult(
            admin, group, "SINGLES", playedAt, "[" + mariaId + "]", "[" + petarId + "]");

    assertThat(response).hasStatus(201);
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.source").isEqualTo("PAST_RESULT");
    json.extractingPath("$.groupId").isEqualTo((int) group);
    json.extractingPath("$.gamePostId").isEqualTo(null);
    json.extractingPath("$.enteredBy").isEqualTo((int) fixture.userId(admin));
    json.extractingPath("$.status").isEqualTo("AWAITING_CONFIRMATION");
    json.extractingPath("$.side1[0].displayName").isEqualTo("Maria");
    json.extractingPath("$.side2[0].displayName").isEqualTo("Petar");
    json.extractingPath("$.winnerSide").isEqualTo(1);
    json.extractingPath("$.canAnswer").isEqualTo(false);
    long id = ResultFixture.idOf(response);
    assertThat(fixture.send("GET", maria, "/api/matches/" + id, null))
        .bodyJson()
        .extractingPath("$.canAnswer")
        .isEqualTo(false);
    assertThat(fixture.send("GET", petar, "/api/matches/" + id, null))
        .bodyJson()
        .extractingPath("$.canAnswer")
        .isEqualTo(true);
  }

  @Test
  void confirm_aPastResult_makesItCount() {
    Instant playedAt = Instant.now().minus(LONG_AGO);
    long id =
        ResultFixture.idOf(
            fixture.enterPastResult(
                admin, group, "SINGLES", playedAt, "[" + mariaId + "]", "[" + petarId + "]"));

    MvcTestResult response = fixture.send("POST", petar, "/api/matches/" + id + "/confirm", null);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.status").isEqualTo("CONFIRMED");
  }

  @Test
  void answer_aPastResultByItsWinner_isForbiddenAndLeavesItWaiting() {
    long id =
        ResultFixture.idOf(
            fixture.enterPastResult(
                admin,
                group,
                "SINGLES",
                Instant.now().minus(LONG_AGO),
                "[" + mariaId + "]",
                "[" + petarId + "]"));

    assertThat(fixture.send("POST", maria, "/api/matches/" + id + "/confirm", null)).hasStatus(403);
    assertThat(
            fixture.send(
                "POST", maria, "/api/matches/" + id + "/dispute", "{\"reason\": \"DIDNT_PLAY\"}"))
        .hasStatus(403);
    assertThat(fixture.send("GET", petar, "/api/matches/" + id, null))
        .bodyJson()
        .extractingPath("$.status")
        .isEqualTo("AWAITING_CONFIRMATION");
    assertThat(fixture.send("GET", maria, "/api/me/matches", null))
        .bodyJson()
        .extractingPath("$.items[0].canAnswer")
        .isEqualTo(false);
  }

  @Test
  void enterPastResult_doubles_keepsBothSides() {
    var memberId = String.valueOf(fixture.userId(member));
    var adminId = String.valueOf(fixture.userId(admin));

    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "DOUBLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "," + adminId + "]",
            "[" + petarId + "," + memberId + "]");

    assertThat(response).hasStatus(201);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.side1[*].displayName")
        .asArray()
        .containsExactlyInAnyOrder("Maria", "Admin");
    assertThat(response).bodyJson().extractingPath("$.side2").asArray().hasSize(2);
  }

  @Test
  void enterPastResult_byAPlainMember_returnsForbidden() {
    MvcTestResult response =
        fixture.enterPastResult(
            maria,
            group,
            "SINGLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "]",
            "[" + petarId + "]");

    assertThat(response).hasStatus(403);
    assertThat(matchCount()).isZero();
  }

  @Test
  void enterPastResult_byANonMemberOrForAnUnknownGroup_returnsNotFound() {
    Instant playedAt = Instant.now().minus(LONG_AGO);

    assertThat(
            fixture.enterPastResult(
                outsider, group, "SINGLES", playedAt, "[" + mariaId + "]", "[" + petarId + "]"))
        .hasStatus(404);
    assertThat(
            fixture.enterPastResult(
                admin, 999_999L, "SINGLES", playedAt, "[" + mariaId + "]", "[" + petarId + "]"))
        .hasStatus(404);
  }

  @Test
  void enterPastResult_deletedGroup_returnsNotFound() {
    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "]",
            "[" + petarId + "]");

    assertThat(response).hasStatus(404);
  }

  @Test
  void enterPastResult_playerNotInTheGroup_returnsBadRequest() {
    var outsiderId = String.valueOf(fixture.userId(outsider));

    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "]",
            "[" + outsiderId + "]");

    assertThat(response).hasStatus(400);
    assertThat(matchCount()).isZero();
  }

  @Test
  void enterPastResult_unknownUserId_returnsNotFoundNotServerError() {
    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "]",
            "[999999]");

    assertThat(response).hasStatus(404);
  }

  @Test
  void enterPastResult_memberWithoutProfile_returnsNotFound() {
    String newcomer = new AuthTestSupport(mvc).registerAndLogin("new@example.com", "New");
    fixture.joinGroup(newcomer, group);
    var newcomerId = String.valueOf(fixture.userId(newcomer));

    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(LONG_AGO),
            "[" + mariaId + "]",
            "[" + newcomerId + "]");

    assertThat(response).hasStatus(404);
  }

  @Test
  void enterPastResult_futureTime_returnsBadRequest() {
    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().plus(Duration.ofHours(1)),
            "[" + mariaId + "]",
            "[" + petarId + "]");

    assertThat(response).hasStatus(400);
  }

  @Test
  void enterPastResult_olderThanAYear_returnsBadRequest() {
    Instant tooOld = Instant.now().minus(Duration.ofDays(366));
    Instant lastDay = Instant.now().minus(Duration.ofDays(364));

    assertThat(
            fixture.enterPastResult(
                admin, group, "SINGLES", tooOld, "[" + mariaId + "]", "[" + petarId + "]"))
        .hasStatus(400);
    assertThat(
            fixture.enterPastResult(
                admin, group, "SINGLES", lastDay, "[" + mariaId + "]", "[" + petarId + "]"))
        .hasStatus(201);
  }

  @Test
  void enterPastResult_wrongNumberOfPlayersOrSamePlayerTwice_returnsBadRequest() {
    Instant playedAt = Instant.now().minus(LONG_AGO);

    assertThat(
            fixture.enterPastResult(
                admin, group, "DOUBLES", playedAt, "[" + mariaId + "]", "[" + petarId + "]"))
        .hasStatus(400);
    assertThat(
            fixture.enterPastResult(
                admin, group, "SINGLES", playedAt, "[" + mariaId + "]", "[" + mariaId + "]"))
        .hasStatus(400);
    assertThat(
            fixture.enterPastResult(admin, group, "SINGLES", playedAt, "[]", "[" + petarId + "]"))
        .hasStatus(400);
    assertThat(
            fixture.enterPastResult(
                admin, group, "SINGLES", playedAt, "[1,2,3]", "[" + petarId + "]"))
        .hasStatus(400);
  }

  @Test
  void enterPastResult_badBody_returnsBadRequest() {
    String uri = "/api/groups/" + group + "/past-results";

    assertThat(fixture.send("POST", admin, uri, "{}")).hasStatus(400);
    String impossible =
        """
        {"format": "SINGLES", "playedAt": "%s", "side1": [%s], "side2": [%s],
         "sets": [{"games1": 6, "games2": 5}]}
        """
            .formatted(Instant.now().minus(LONG_AGO), mariaId, petarId);
    assertThat(fixture.send("POST", admin, uri, impossible)).hasStatus(400);
    String noSets = impossible.replace("[{\"games1\": 6, \"games2\": 5}]", "[]");
    assertThat(fixture.send("POST", admin, uri, noSets)).hasStatus(400);
  }

  private int matchCount() {
    return jdbc.queryForObject("SELECT count(*) FROM matches", Integer.class);
  }
}
