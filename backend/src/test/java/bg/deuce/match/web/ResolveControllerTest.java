package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.MatchConfirmedEvent;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.json.AbstractJsonContentAssert;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
class ResolveControllerTest extends ScoreAnswerTestBase {

  @Test
  void resolve_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/matches/1/resolve").exchange()).hasStatus(401);
  }

  @Test
  void resolve_keptScore_resolvesTheMatchAndPublishesTheEvent() {
    long match = disputedGroupMatch(WRONG_SCORE_WITH_PROPOSAL);

    MvcTestResult response = resolve(admin, match, "KEPT_SCORE");

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("RESOLVED");
    json.extractingPath("$.winnerSide").isEqualTo(1);
    json.extractingPath("$.sets[0].games1").isEqualTo(6);
    json.extractingPath("$.confirmedAt").isNotNull();
    json.extractingPath("$.dispute.resolution").isEqualTo("KEPT_SCORE");
    json.extractingPath("$.dispute.resolvedAt").isNotNull();
    assertThat(
            jdbc.queryForObject(
                "SELECT resolved_by FROM disputes WHERE match_id = ?", Long.class, match))
        .isEqualTo(fixture.userId(admin));
    assertThat(confirmedEvents()).hasSize(1);
    MatchConfirmedEvent event = confirmedEvents().getFirst();
    assertThat(event.matchId()).isEqualTo(match);
    assertThat(event.winnerSide()).isEqualTo(1);
    assertThat(event.confirmedAt()).isEqualTo(confirmedAtOf(match));
  }

  @Test
  void resolve_usedProposal_replacesTheSetsFlipsTheWinnerAndPublishesTheEvent() {
    long match = disputedGroupMatch(WRONG_SCORE_WITH_PROPOSAL);

    MvcTestResult response = resolve(admin, match, "USED_PROPOSAL");

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("RESOLVED");
    json.extractingPath("$.winnerSide").isEqualTo(2);
    json.extractingPath("$.sets[0].games1").isEqualTo(2);
    json.extractingPath("$.sets[0].games2").isEqualTo(6);
    json.extractingPath("$.sets[1].games2").isEqualTo(6);
    json.extractingPath("$.dispute.resolution").isEqualTo("USED_PROPOSAL");
    assertThat(confirmedEvents()).hasSize(1);
    assertThat(confirmedEvents().getFirst().winnerSide()).isEqualTo(2);
    assertThat(confirmedEvents().getFirst().confirmedAt()).isEqualTo(confirmedAtOf(match));
  }

  @Test
  void resolve_voided_voidsTheMatchWithoutAnEvent() {
    long match = disputedGroupMatch(WRONG_SCORE_WITH_PROPOSAL);

    MvcTestResult response = resolve(admin, match, "VOIDED");

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.status").isEqualTo("VOIDED");
    assertThat(response).bodyJson().extractingPath("$.dispute.resolution").isEqualTo("VOIDED");
    assertThat(response).bodyJson().extractingPath("$.confirmedAt").isNull();
    assertThat(
            jdbc.queryForObject(
                "SELECT resolved_by FROM disputes WHERE match_id = ?", Long.class, match))
        .isEqualTo(fixture.userId(admin));
    assertThat(confirmedEvents()).isEmpty();
  }

  @Test
  void resolve_usedProposalWithoutAProposal_returnsConflictAndChangesNothing() {
    long match = disputedGroupMatch(DIDNT_PLAY);

    assertThat(resolve(admin, match, "USED_PROPOSAL")).hasStatus(409);

    assertThat(statusOf(match)).isEqualTo("DISPUTED");
    assertThat(confirmedEvents()).isEmpty();
    assertThat(resolve(admin, match, "KEPT_SCORE")).hasStatusOk();
  }

  @Test
  void resolve_byAPlainMemberOfTheGroup_returnsForbidden() {
    long match = disputedGroupMatch(DIDNT_PLAY);

    assertThat(resolve(member, match, "KEPT_SCORE")).hasStatus(403);
    assertThat(resolve(petar, match, "KEPT_SCORE")).hasStatus(403);
    assertThat(statusOf(match)).isEqualTo("DISPUTED");
  }

  @Test
  void resolve_byTheNonAdminPlayersOfTheMatch_returnsForbidden() {
    long match = disputedGroupMatch(DIDNT_PLAY);

    assertThat(resolve(ivan, match, "KEPT_SCORE")).hasStatus(403);
    assertThat(resolve(maria, match, "VOIDED")).hasStatus(403);
  }

  @Test
  void resolve_byANonMemberOfTheGroup_returnsNotFound() {
    long match = disputedGroupMatch(DIDNT_PLAY);

    assertThat(resolve(outsider, match, "KEPT_SCORE")).hasStatus(404);
    assertThat(resolve(admin, 999_999L, "KEPT_SCORE")).hasStatus(404);
    assertThat(statusOf(match)).isEqualTo("DISPUTED");
  }

  @Test
  void resolve_aMatchWithoutAGroup_returnsNotFound() {
    long match = singlesMatch(null);
    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatusOk();

    assertThat(resolve(admin, match, "KEPT_SCORE")).hasStatus(404);
    assertThat(resolve(ivan, match, "KEPT_SCORE")).hasStatus(404);
  }

  @Test
  void resolve_aMatchThatIsNotDisputed_returnsConflict() {
    long waiting = singlesMatch(group);
    long confirmed = singlesMatch(group);
    assertThat(confirm(maria, confirmed)).hasStatusOk();

    assertThat(resolve(admin, waiting, "KEPT_SCORE")).hasStatus(409);
    assertThat(resolve(admin, confirmed, "VOIDED")).hasStatus(409);
    assertThat(statusOf(waiting)).isEqualTo("AWAITING_CONFIRMATION");
    assertThat(statusOf(confirmed)).isEqualTo("CONFIRMED");
    assertThat(confirmedEvents()).hasSize(1);
  }

  @Test
  void resolve_anAlreadyResolvedMatch_returnsConflictAndPublishesOnce() {
    long match = disputedGroupMatch(DIDNT_PLAY);
    assertThat(resolve(admin, match, "KEPT_SCORE")).hasStatusOk();

    assertThat(resolve(admin, match, "VOIDED")).hasStatus(409);

    assertThat(statusOf(match)).isEqualTo("RESOLVED");
    assertThat(confirmedEvents()).hasSize(1);
  }

  @Test
  void resolve_anAdminWhoPlayedInTheMatch_mayResolveIt() {
    MvcTestResult promoted =
        fixture.send(
            "PATCH",
            admin,
            "/api/groups/" + group + "/members/" + fixture.userId(ivan),
            "{\"role\": \"ADMIN\"}");
    assertThat(promoted).hasStatusOk();
    long match = singlesMatch(group);
    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatusOk();

    assertThat(resolve(ivan, match, "KEPT_SCORE")).hasStatusOk();

    assertThat(statusOf(match)).isEqualTo("RESOLVED");
  }

  @Test
  void resolve_missingOrUnknownOutcome_returnsBadRequest() {
    long match = disputedGroupMatch(DIDNT_PLAY);
    String uri = "/api/matches/" + match + "/resolve";

    assertThat(fixture.send("POST", admin, uri, "{}")).hasStatus(400);
    assertThat(fixture.send("POST", admin, uri, "{\"outcome\": \"SPLIT\"}")).hasStatus(400);
  }
}
