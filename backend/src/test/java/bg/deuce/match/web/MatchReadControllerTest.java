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
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class MatchReadControllerTest {

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;
  private ResultFixture fixture;

  private String admin;
  private String maria;
  private String petar;
  private String groupMember;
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
    groupMember = auth.registerPlayer("member@example.com", "Member", district);
    outsider = auth.registerPlayer("outsider@example.com", "Outsider", district);
    group = fixture.createGroup(admin);
    fixture.joinGroup(maria, group);
    fixture.joinGroup(petar, group);
    fixture.joinGroup(groupMember, group);
    mariaId = String.valueOf(fixture.userId(maria));
    petarId = String.valueOf(fixture.userId(petar));
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void everyEndpoint_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/matches/1").exchange()).hasStatus(401);
    assertThat(mvc.get().uri("/api/me/matches").exchange()).hasStatus(401);
  }

  @Test
  void get_byAPlayer_returnsTheMatch() {
    long id = pastMatch(Duration.ofDays(3));

    MvcTestResult response = fixture.send("GET", maria, "/api/matches/" + id, null);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.id").isEqualTo((int) id);
    assertThat(response).bodyJson().extractingPath("$.side1[0].displayName").isEqualTo("Maria");
    assertThat(response).bodyJson().extractingPath("$.sets").asArray().hasSize(2);
  }

  @Test
  void get_byAGroupMemberWhoDidNotPlay_returnsTheMatchButTheyCannotAnswer() {
    long id = pastMatch(Duration.ofDays(3));

    MvcTestResult response = fixture.send("GET", groupMember, "/api/matches/" + id, null);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.canAnswer").isEqualTo(false);
  }

  @Test
  void get_byAnOutsiderOrForAnUnknownMatch_returnsNotFound() {
    long id = pastMatch(Duration.ofDays(3));

    assertThat(fixture.send("GET", outsider, "/api/matches/" + id, null)).hasStatus(404);
    assertThat(fixture.send("GET", maria, "/api/matches/999999", null)).hasStatus(404);
  }

  @Test
  void get_afterTheGroupIsDeleted_isVisibleToPlayersOnly() {
    long id = pastMatch(Duration.ofDays(3));
    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(fixture.send("GET", maria, "/api/matches/" + id, null)).hasStatusOk();
    assertThat(fixture.send("GET", groupMember, "/api/matches/" + id, null)).hasStatus(404);
    assertThat(fixture.send("GET", admin, "/api/matches/" + id, null)).hasStatus(404);
  }

  @Test
  void get_gameMatchOfAGameWithoutGroup_isVisibleToItsPlayersOnly() {
    long game = fixture.startedGame(maria, "SINGLES", Duration.ofHours(2), petar);
    long id =
        ResultFixture.idOf(fixture.enterResult(maria, game, "null", ResultFixture.STRAIGHT_SETS));

    assertThat(fixture.send("GET", petar, "/api/matches/" + id, null)).hasStatusOk();
    assertThat(fixture.send("GET", groupMember, "/api/matches/" + id, null)).hasStatus(404);
  }

  @Test
  void mine_listsOnlyMatchesTheCallerPlayedNewestFirst() {
    long oldest = pastMatch(Duration.ofDays(9));
    long newest = pastMatch(Duration.ofDays(1));
    long middle = pastMatch(Duration.ofDays(5));

    MvcTestResult response = fixture.send("GET", maria, "/api/me/matches", null);

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactly((int) newest, (int) middle, (int) oldest);
    assertThat(response).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
    assertThat(response).bodyJson().extractingPath("$.page").isEqualTo(0);
    assertThat(response).bodyJson().extractingPath("$.size").isEqualTo(20);
    assertThat(fixture.send("GET", outsider, "/api/me/matches", null))
        .bodyJson()
        .extractingPath("$.items")
        .asArray()
        .isEmpty();
  }

  @Test
  void mine_withAStatus_listsOnlyThatStatus() {
    long waiting = pastMatch(Duration.ofDays(2));
    long voided = pastMatch(Duration.ofDays(4));
    jdbc.update("UPDATE matches SET status = 'VOIDED' WHERE id = ?", voided);

    MvcTestResult voidedOnly = fixture.send("GET", maria, "/api/me/matches?status=VOIDED", null);
    MvcTestResult waitingOnly =
        fixture.send("GET", maria, "/api/me/matches?status=AWAITING_CONFIRMATION", null);

    assertThat(voidedOnly)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactly((int) voided);
    assertThat(waitingOnly)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactly((int) waiting);
    assertThat(fixture.send("GET", maria, "/api/me/matches?status=CONFIRMED", null))
        .bodyJson()
        .extractingPath("$.items")
        .asArray()
        .isEmpty();
  }

  @Test
  void mine_paging_splitsTheListAndSaysWhetherThereIsMore() {
    long newest = pastMatch(Duration.ofDays(1));
    long middle = pastMatch(Duration.ofDays(2));
    long oldest = pastMatch(Duration.ofDays(3));

    MvcTestResult first = fixture.send("GET", maria, "/api/me/matches?size=2", null);
    MvcTestResult second = fixture.send("GET", maria, "/api/me/matches?size=2&page=1", null);
    MvcTestResult beyond = fixture.send("GET", maria, "/api/me/matches?size=2&page=5", null);

    assertThat(first)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactly((int) newest, (int) middle);
    assertThat(first).bodyJson().extractingPath("$.hasNext").isEqualTo(true);
    assertThat(second)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .asArray()
        .containsExactly((int) oldest);
    assertThat(second).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
    assertThat(second).bodyJson().extractingPath("$.page").isEqualTo(1);
    assertThat(beyond).bodyJson().extractingPath("$.items").asArray().isEmpty();
  }

  @Test
  void mine_badParameters_returnBadRequest() {
    assertThat(fixture.send("GET", maria, "/api/me/matches?status=NOPE", null)).hasStatus(400);
    assertThat(fixture.send("GET", maria, "/api/me/matches?size=0", null)).hasStatus(400);
    assertThat(fixture.send("GET", maria, "/api/me/matches?size=51", null)).hasStatus(400);
    assertThat(fixture.send("GET", maria, "/api/me/matches?page=-1", null)).hasStatus(400);
    assertThat(fixture.send("GET", maria, "/api/me/matches?page=abc", null)).hasStatus(400);
  }

  @Test
  void mine_showsWhetherTheCallerCanAnswerEachMatch() {
    long game = fixture.startedGame(maria, "SINGLES", Duration.ofHours(2), petar);
    fixture.enterResult(maria, game, "null", ResultFixture.STRAIGHT_SETS);

    assertThat(fixture.send("GET", maria, "/api/me/matches", null))
        .bodyJson()
        .extractingPath("$.items[0].canAnswer")
        .isEqualTo(false);
    assertThat(fixture.send("GET", petar, "/api/me/matches", null))
        .bodyJson()
        .extractingPath("$.items[0].canAnswer")
        .isEqualTo(true);
  }

  private long pastMatch(Duration ago) {
    MvcTestResult response =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(ago),
            "[" + mariaId + "]",
            "[" + petarId + "]");
    assertThat(response).hasStatus(201);
    return ResultFixture.idOf(response);
  }
}
