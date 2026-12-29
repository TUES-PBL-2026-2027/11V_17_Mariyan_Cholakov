package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class ActorNameNotificationTest extends NotificationTestBase {

  @Test
  void playerJoined_namesTheJoiner() {
    long game = openGame(ivan);
    assertThat(join(maria, game)).hasStatusOk();

    assertThat(firstOf(ivan)).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Maria");
  }

  @Test
  void scoreToConfirm_namesWhoeverEnteredTheScore() {
    matchEnteredBy(ivan, maria, null);

    assertThat(firstOf(maria)).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Ivan");
  }

  @Test
  void scoreToConfirm_ofAPastResult_namesTheAdminWhoIsNotAPlayer() {
    fixture.enterPastResult(
        admin,
        group,
        "SINGLES",
        Instant.now().minus(Duration.ofDays(3)),
        "[" + fixture.userId(ivan) + "]",
        "[" + fixture.userId(maria) + "]");

    assertThat(firstOf(maria)).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Admin");
  }

  @Test
  void scoreDisputed_namesThePlayerWhoDisputed() {
    disputedGroupMatch();

    MvcTestResult response = firstOf(ivan);

    assertThat(response).bodyJson().extractingPath("$.items[0].kind").isEqualTo("SCORE_DISPUTED");
    assertThat(response).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Maria");
  }

  @Test
  void disputeSettled_namesThePlayerWhoAccepted() {
    long match = disputedGroupMatch();
    assertThat(accept(ivan, match)).hasStatusOk();

    MvcTestResult response = firstOf(maria);

    assertThat(response).bodyJson().extractingPath("$.items[0].kind").isEqualTo("DISPUTE_SETTLED");
    assertThat(response).bodyJson().extractingPath("$.items[0].actorName").isEqualTo("Ivan");
  }

  @Test
  void matchVoided_hasNoActor() {
    long match = disputedGroupMatch();
    assertThat(reject(ivan, match)).hasStatusOk();

    MvcTestResult response = firstOf(maria);

    assertThat(response).bodyJson().extractingPath("$.items[0].kind").isEqualTo("MATCH_VOIDED");
    assertThat(response).bodyJson().extractingPath("$.items[0].actorName").isNull();
  }

  @Test
  void actorName_afterTheActorRenamed_showsTheNewName() {
    long game = openGame(ivan);
    assertThat(join(maria, game)).hasStatusOk();

    MvcTestResult renamed =
        fixture.send("PATCH", maria, "/api/me", "{\"displayName\": \"Maria K.\"}");

    assertThat(renamed).hasStatusOk();
    assertThat(firstOf(ivan))
        .bodyJson()
        .extractingPath("$.items[0].actorName")
        .isEqualTo("Maria K.");
  }

  @Test
  void markRead_alsoCarriesTheActorName() {
    long game = openGame(ivan);
    assertThat(join(maria, game)).hasStatusOk();
    Object id = assertThat(firstOf(ivan)).bodyJson().extractingPath("$.items[0].id").actual();

    MvcTestResult read = fixture.send("POST", ivan, "/api/notifications/" + id + "/read", null);

    assertThat(read).bodyJson().extractingPath("$.actorName").isEqualTo("Maria");
  }

  private MvcTestResult firstOf(String token) {
    return fixture.send("GET", token, "/api/notifications", null);
  }
}
