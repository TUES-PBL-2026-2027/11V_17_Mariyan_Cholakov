package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
class DisputeControllerTest extends ScoreAnswerTestBase {

  @Test
  void dispute_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/matches/1/dispute").exchange()).hasStatus(401);
  }

  @Test
  void dispute_byTheOpponentOfAGroupMatch_marksItDisputedAndReturnsTheDispute() {
    long match = singlesMatch(group);

    MvcTestResult response = dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL);

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("DISPUTED");
    json.extractingPath("$.canAnswer").isEqualTo(false);
    json.extractingPath("$.canAnswerDispute").isEqualTo(false);
    json.extractingPath("$.dispute.reason").isEqualTo("WRONG_SCORE");
    json.extractingPath("$.dispute.comment").isEqualTo("We played it the other way");
    json.extractingPath("$.dispute.raisedBy").isEqualTo((int) fixture.userId(maria));
    json.extractingPath("$.dispute.proposedSets[0].games1").isEqualTo(2);
    json.extractingPath("$.dispute.proposedSets[1].games2").isEqualTo(6);
    json.extractingPath("$.dispute.resolution").isNull();
    json.extractingPath("$.dispute.resolvedAt").isNull();
    assertThat(confirmedEvents()).isEmpty();
  }

  @Test
  void dispute_theDisputeShowsInTheMatchAndInTheListOfItsPlayers() {
    long match = singlesMatch(group);
    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();

    MvcTestResult single = fixture.send("GET", member, "/api/matches/" + match, null);
    MvcTestResult list = fixture.send("GET", ivan, "/api/me/matches?status=DISPUTED", null);

    assertThat(single).bodyJson().extractingPath("$.dispute.reason").isEqualTo("WRONG_SCORE");
    assertThat(list)
        .bodyJson()
        .extractingPath("$.items[0].dispute.reason")
        .isEqualTo("WRONG_SCORE");
  }

  @ParameterizedTest
  @ValueSource(booleans = {true, false})
  void dispute_thatTheMatchWasNotPlayed_voidsItAtOnceWithOrWithoutAGroup(boolean inAGroup) {
    long match = singlesMatch(inAGroup ? group : null);

    MvcTestResult response = dispute(maria, match, DIDNT_PLAY);

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("VOIDED");
    json.extractingPath("$.canAnswerDispute").isEqualTo(false);
    json.extractingPath("$.dispute.resolution").isEqualTo("VOIDED");
    json.extractingPath("$.dispute.resolvedAt").isNotNull();
    json.extractingPath("$.dispute.proposedSets").isNull();
    assertThat(
            jdbc.queryForObject(
                "SELECT resolved_by FROM disputes WHERE match_id = ?", Long.class, match))
        .isNull();
    assertThat(confirmedEvents()).isEmpty();
  }

  @Test
  void dispute_thatTheMatchWasNotPlayedWithAProposal_returnsBadRequest() {
    long match = singlesMatch(group);
    var body = "{\"reason\": \"DIDNT_PLAY\", \"proposedSets\": " + PROPOSAL_SIDE2_WINS + "}";

    assertThat(dispute(maria, match, body)).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_forSomethingElse_returnsBadRequest() {
    long match = singlesMatch(group);

    assertThat(dispute(maria, match, "{\"reason\": \"OTHER\"}")).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_wrongScoreWithoutProposedSets_returnsBadRequest() {
    long match = singlesMatch(group);

    assertThat(dispute(maria, match, "{\"reason\": \"WRONG_SCORE\"}")).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_withAnImpossibleProposal_returnsBadRequest() {
    long match = singlesMatch(group);
    var body = "{\"reason\": \"WRONG_SCORE\", \"proposedSets\": [{\"games1\": 6, \"games2\": 5}]}";

    assertThat(dispute(maria, match, body)).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_withEmptyOrTooManyProposedSets_returnsBadRequest() {
    long match = singlesMatch(group);
    var four = "{\"games1\":6,\"games2\":0}";
    String tooMany = "[" + String.join(",", four, four, four, four) + "]";

    assertThat(dispute(maria, match, "{\"reason\": \"WRONG_SCORE\", \"proposedSets\": []}"))
        .hasStatus(400);
    assertThat(
            dispute(
                maria, match, "{\"reason\": \"WRONG_SCORE\", \"proposedSets\": " + tooMany + "}"))
        .hasStatus(400);
  }

  @Test
  void dispute_commentWithANulCharacter_returnsBadRequest() {
    long match = singlesMatch(group);
    var body = "{\"reason\": \"DIDNT_PLAY\", \"comment\": \"bad\\u0000text\"}";

    assertThat(dispute(maria, match, body)).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_commentOverTheLimit_returnsBadRequest() {
    long match = singlesMatch(group);
    var body = "{\"reason\": \"DIDNT_PLAY\", \"comment\": \"%s\"}";

    assertThat(dispute(maria, match, body.formatted("x".repeat(301)))).hasStatus(400);
    assertThat(dispute(maria, match, body.formatted("x".repeat(300)))).hasStatusOk();
  }

  @Test
  void dispute_missingOrUnknownReason_returnsBadRequest() {
    long match = singlesMatch(group);

    assertThat(dispute(maria, match, "{}")).hasStatus(400);
    assertThat(dispute(maria, match, "{\"reason\": \"BORED\"}")).hasStatus(400);
  }

  @Test
  void dispute_aConfirmedMatch_returnsConflict() {
    long match = singlesMatch(group);
    assertThat(confirm(maria, match)).hasStatusOk();

    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatus(409);
    assertThat(statusOf(match)).isEqualTo("CONFIRMED");
  }

  @Test
  void dispute_twice_returnsConflict() {
    long match = singlesMatch(group);
    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatusOk();

    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatus(409);
  }

  @Test
  void dispute_byTheEnterer_returnsForbidden() {
    long match = singlesMatch(group);

    assertThat(dispute(ivan, match, DIDNT_PLAY)).hasStatus(403);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void dispute_byAnOutsider_returnsNotFound() {
    long match = singlesMatch(group);

    assertThat(dispute(outsider, match, DIDNT_PLAY)).hasStatus(404);
    assertThat(dispute(maria, 999_999L, DIDNT_PLAY)).hasStatus(404);
  }

  @Test
  void dispute_aMatchOutsideAnyGroup_waitsForTheOtherSideLikeAnyOther() {
    long match = singlesMatch(null);

    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();

    assertThat(statusOf(match)).isEqualTo("DISPUTED");
  }

  @Test
  void dispute_aMatchOfADeletedGroup_waitsForTheOtherSideAllTheSame() {
    long match = singlesMatch(group);
    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();

    assertThat(statusOf(match)).isEqualTo("DISPUTED");
    assertThat(accept(ivan, match)).hasStatusOk();
  }

  @Test
  void groupDeleted_leavesItsDisputedMatchesWaitingForTheirPlayers() {
    long disputed = disputedGroupMatch();

    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(statusOf(disputed)).isEqualTo("DISPUTED");
    assertThat(
            jdbc.queryForObject(
                "SELECT resolution FROM disputes WHERE match_id = ?", String.class, disputed))
        .isNull();
  }

  @Test
  void dispute_proposingATiebreakBeyondTheLimit_isBadRequestAndChangesNothing() {
    long match = singlesMatch(group);

    MvcTestResult response =
        dispute(
            maria,
            match,
            "{\"reason\": \"WRONG_SCORE\", \"proposedSets\": [{\"games1\": 6, \"games2\": 7,"
                + " \"tiebreak1\": 39998, \"tiebreak2\": 40000}]}");

    assertThat(response).hasStatus(400);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }
}
