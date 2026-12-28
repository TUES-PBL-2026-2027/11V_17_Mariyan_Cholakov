package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.match.service.AutoConfirmService;
import bg.deuce.match.web.ResultFixture;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class MatchNotificationTest extends NotificationTestBase {

  @Autowired AutoConfirmService autoConfirm;

  @Test
  void enterGameResult_notifiesTheOpponentAndNotTheEnterer() {
    long match = matchEnteredBy(ivan, maria, null);

    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(ivan)).isEmpty();
    assertThat(payloadOf(maria)).contains("\"matchId\": " + match);
  }

  @Test
  void enterGameResult_doubles_notifiesTheOtherSideAndNotThePartner() {
    long game = fixture.startedGame(ivan, "DOUBLES", Duration.ofHours(2), maria, petar, dana);
    String partner = String.valueOf(fixture.userId(petar));

    MvcTestResult entered = fixture.enterResult(ivan, game, partner, ResultFixture.STRAIGHT_SETS);

    assertThat(entered).hasStatus(201);
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(dana)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(ivan)).isEmpty();
    assertThat(matchKindsOf(petar)).isEmpty();
  }

  @Test
  void enterPastResult_byAnAdmin_notifiesBothPlayersAndNotTheAdmin() {
    MvcTestResult entered =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(Duration.ofDays(3)),
            "[" + fixture.userId(ivan) + "]",
            "[" + fixture.userId(maria) + "]");

    assertThat(entered).hasStatus(201);
    assertThat(matchKindsOf(ivan)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(admin)).isEmpty();
  }

  @Test
  void dispute_withAProposal_asksTheOtherSideAndNobodyElse() {
    long match = disputedGroupMatch();

    assertThat(matchKindsOf(ivan)).containsExactly("SCORE_DISPUTED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM");
    assertThat(matchKindsOf(admin)).isEmpty();
    assertThat(payloadOf(ivan, "SCORE_DISPUTED")).contains("\"matchId\": " + match);
  }

  @Test
  void accept_tellsTheDisputerOnly() {
    long match = disputedGroupMatch();

    assertThat(accept(ivan, match)).hasStatusOk();

    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "DISPUTE_SETTLED");
    assertThat(matchKindsOf(ivan)).containsExactly("SCORE_DISPUTED");
    assertThat(countOfKind("DISPUTE_SETTLED")).isEqualTo(1);
  }

  @Test
  void reject_tellsTheDisputerOnlyThatTheMatchWasVoided() {
    long match = disputedGroupMatch();

    assertThat(reject(ivan, match)).hasStatusOk();

    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "MATCH_VOIDED");
    assertThat(matchKindsOf(ivan)).containsExactly("SCORE_DISPUTED");
    assertThat(countOfKind("DISPUTE_SETTLED")).isZero();
    assertThat(payloadOf(maria, "MATCH_VOIDED")).contains("\"matchId\": " + match);
  }

  @Test
  void autoConfirm_ofAProposal_tellsEveryPlayerOnce() {
    disputedGroupMatch();

    autoConfirm.confirmDue(Instant.now().plus(Duration.ofHours(49)));

    assertThat(matchKindsOf(ivan)).containsExactly("SCORE_DISPUTED", "DISPUTE_SETTLED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "DISPUTE_SETTLED");
    assertThat(countOfKind("DISPUTE_SETTLED")).isEqualTo(2);
  }

  @Test
  void dispute_thatTheMatchWasNotPlayed_tellsTheOtherPlayersOnly() {
    long match = matchEnteredBy(ivan, maria, null);

    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatusOk();

    assertThat(matchKindsOf(ivan)).containsExactly("MATCH_VOIDED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM");
  }

  @Test
  void deleteGroup_tellsNobodyAboutItsDisputedMatches() {
    disputedGroupMatch();
    int before = countOfKind("MATCH_VOIDED");

    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(countOfKind("MATCH_VOIDED")).isEqualTo(before);
  }

  @Test
  void accept_whenRefused_notifiesNoOne() {
    long waiting = matchEnteredBy(ivan, maria, group);
    int before = totalNotifications();

    assertThat(accept(maria, waiting)).hasStatus(409);

    assertThat(totalNotifications()).isEqualTo(before);
  }

  // Setting up a game makes the joiners notify its author, which is not what these tests are about.
  private List<String> matchKindsOf(String token) {
    return kindsOf(token).stream().filter(kind -> !kind.equals("PLAYER_JOINED")).toList();
  }

  private String payloadOf(String token) {
    return payloadOf(token, "SCORE_TO_CONFIRM");
  }

  private String payloadOf(String token, String kind) {
    return jdbc.queryForObject(
        "SELECT payload::text FROM notifications WHERE user_id = ? AND kind = ?",
        String.class,
        fixture.userId(token),
        kind);
  }
}
