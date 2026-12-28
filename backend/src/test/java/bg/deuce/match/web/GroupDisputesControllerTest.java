package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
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
class GroupDisputesControllerTest extends ScoreAnswerTestBase {

  private MvcTestResult disputes(String token, long groupId) {
    return fixture.send("GET", token, "/api/groups/" + groupId + "/disputes", null);
  }

  @Test
  void disputes_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/groups/1/disputes").exchange()).hasStatus(401);
  }

  @Test
  void disputes_forAnAdminWhoDidNotPlay_showsTheMatchWithItsDispute() {
    long match = disputedGroupMatch(WRONG_SCORE_WITH_PROPOSAL);

    MvcTestResult response = disputes(admin, group);

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.length()").isEqualTo(1);
    json.extractingPath("$[0].id").asNumber().isEqualTo((int) match);
    json.extractingPath("$[0].status").isEqualTo("DISPUTED");
    json.extractingPath("$[0].canAnswer").isEqualTo(false);
    json.extractingPath("$[0].dispute.reason").isEqualTo("WRONG_SCORE");
    json.extractingPath("$[0].dispute.comment").isEqualTo("We played it the other way");
    json.extractingPath("$[0].dispute.proposedSets[0].games2").isEqualTo(6);
  }

  @Test
  void disputes_listsTheOneThatHasWaitedLongestFirst() {
    long enteredFirst = singlesMatch(group);
    long enteredSecond = singlesMatch(group);
    assertThat(dispute(maria, enteredSecond, DIDNT_PLAY)).hasStatusOk();
    assertThat(dispute(maria, enteredFirst, DIDNT_PLAY)).hasStatusOk();

    AbstractJsonContentAssert<?> json = assertThat(disputes(admin, group)).bodyJson();

    json.extractingPath("$[0].id").asNumber().isEqualTo((int) enteredSecond);
    json.extractingPath("$[1].id").asNumber().isEqualTo((int) enteredFirst);
  }

  @Test
  void disputes_leavesOutWaitingSettledAndOtherGroupsMatches() {
    long otherGroup = fixture.createGroup(admin);
    fixture.joinGroup(ivan, otherGroup);
    fixture.joinGroup(maria, otherGroup);
    assertThat(dispute(maria, singlesMatch(otherGroup), DIDNT_PLAY)).hasStatusOk();
    singlesMatch(group);
    assertThat(resolve(admin, disputedGroupMatch(DIDNT_PLAY), "KEPT_SCORE")).hasStatusOk();
    long open = disputedGroupMatch(DIDNT_PLAY);

    AbstractJsonContentAssert<?> json = assertThat(disputes(admin, group)).bodyJson();

    json.extractingPath("$.length()").isEqualTo(1);
    json.extractingPath("$[0].id").asNumber().isEqualTo((int) open);
  }

  @Test
  void disputes_withNoneOpen_returnsAnEmptyList() {
    MvcTestResult response = disputes(admin, group);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.length()").isEqualTo(0);
  }

  @Test
  void disputes_forAPlainMemberOrAPlayer_returnsForbidden() {
    disputedGroupMatch(DIDNT_PLAY);

    assertThat(disputes(member, group)).hasStatus(403);
    assertThat(disputes(maria, group)).hasStatus(403);
  }

  @Test
  void disputes_forAnOutsider_returnsNotFound() {
    disputedGroupMatch(DIDNT_PLAY);

    assertThat(disputes(outsider, group)).hasStatus(404);
    assertThat(disputes(admin, 999_999L)).hasStatus(404);
  }

  @Test
  void disputes_ofADeletedGroup_returnsNotFound() {
    disputedGroupMatch(DIDNT_PLAY);
    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(disputes(admin, group)).hasStatus(404);
  }
}
