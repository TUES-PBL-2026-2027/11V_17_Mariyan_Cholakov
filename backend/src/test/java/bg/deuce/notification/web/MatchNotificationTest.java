package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.match.web.ResultFixture;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class MatchNotificationTest extends NotificationTestBase {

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

  @ParameterizedTest
  @ValueSource(strings = {"KEPT_SCORE", "USED_PROPOSAL"})
  void resolve_aSettlingOutcome_notifiesBothPlayersExactlyOnce(String outcome) {
    long match = disputedGroupMatch(WRONG_SCORE_WITH_PROPOSAL);

    assertThat(resolve(admin, match, outcome)).hasStatusOk();

    assertThat(countOfKind("DISPUTE_SETTLED")).isEqualTo(2);
    assertThat(matchKindsOf(ivan)).containsExactly("DISPUTE_SETTLED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "DISPUTE_SETTLED");
    assertThat(matchKindsOf(admin)).isEmpty();
    assertThat(payloadOf(maria, "DISPUTE_SETTLED")).contains("\"outcome\": \"" + outcome + "\"");
  }

  @Test
  void resolve_voided_notifiesBothPlayersThatTheMatchWasVoided() {
    long match = disputedGroupMatch(DIDNT_PLAY);

    assertThat(resolve(admin, match, "VOIDED")).hasStatusOk();

    assertThat(matchKindsOf(ivan)).containsExactly("MATCH_VOIDED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "MATCH_VOIDED");
    assertThat(countOfKind("DISPUTE_SETTLED")).isZero();
    assertThat(payloadOf(ivan, "MATCH_VOIDED")).contains("\"matchId\": " + match);
  }

  @Test
  void dispute_withoutALiveGroup_notifiesBothPlayersThatTheMatchWasVoided() {
    long match = matchEnteredBy(ivan, maria, null);

    assertThat(dispute(maria, match, DIDNT_PLAY)).hasStatusOk();

    assertThat(matchKindsOf(ivan)).containsExactly("MATCH_VOIDED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "MATCH_VOIDED");
    assertThat(countOfKind("MATCH_VOIDED")).isEqualTo(2);
  }

  @Test
  void deleteGroup_voidsItsDisputedMatchesAndNotifiesEveryPlayerOnce() {
    disputedGroupMatch(DIDNT_PLAY);

    assertThat(fixture.send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    assertThat(matchKindsOf(ivan)).containsExactly("MATCH_VOIDED");
    assertThat(matchKindsOf(maria)).containsExactly("SCORE_TO_CONFIRM", "MATCH_VOIDED");
    assertThat(countOfKind("MATCH_VOIDED")).isEqualTo(2);
  }

  @Test
  void resolve_whenRefused_notifiesNoOne() {
    long waiting = matchEnteredBy(ivan, maria, group);
    int before = totalNotifications();

    assertThat(resolve(admin, waiting, "KEPT_SCORE")).hasStatus(409);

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
