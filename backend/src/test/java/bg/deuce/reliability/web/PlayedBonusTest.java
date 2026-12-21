package bg.deuce.reliability.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.common.MatchConfirmedEvent;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.support.TransactionTemplate;

/** Scores move after the commit of a confirmed match, so these go through the real HTTP path. */
@RecordApplicationEvents
class PlayedBonusTest extends ReliabilityTestBase {

  @Autowired ApplicationEvents events;
  @Autowired ApplicationEventPublisher publisher;
  @Autowired TransactionTemplate transactions;

  @Test
  void confirm_gameMatch_addsTwoPointsToBothPlayers() {
    setReliability(ivan, 95);
    setReliability(maria, 80);

    playAndConfirm();

    assertThat(reliabilityOf(ivan)).isEqualTo(97);
    assertThat(reliabilityOf(maria)).isEqualTo(82);
    assertThat(eventKindsOf(ivan)).containsExactly("PLAYED");
    assertThat(eventKindsOf(maria)).containsExactly("PLAYED");
  }

  @Test
  void confirm_scoreAt99_isCappedAt100() {
    setReliability(ivan, 99);

    playAndConfirm();

    assertThat(reliabilityOf(ivan)).isEqualTo(100);
    assertThat(reliabilityOf(maria)).isEqualTo(100);
  }

  @Test
  void confirm_beforeTheAnswer_changesNothing() {
    setReliability(ivan, 90);
    long game = game(ivan, Duration.ofHours(-2), maria);

    enterResult(ivan, game, "null");

    assertThat(reliabilityOf(ivan)).isEqualTo(90);
    assertThat(eventKindsOf(ivan)).isEmpty();
  }

  @Test
  void confirm_doublesGameMatch_addsTwoPointsToAllFourPlayers() {
    for (String player : new String[] {ivan, maria, petar, dana}) {
      setReliability(player, 90);
    }
    long game = gameOf("DOUBLES", ivan, Duration.ofHours(-2), maria, petar, dana);
    long match = enterResult(ivan, game, String.valueOf(userId(petar)));

    confirm(maria, match);

    for (String player : new String[] {ivan, maria, petar, dana}) {
      assertThat(reliabilityOf(player)).isEqualTo(92);
    }
  }

  @Test
  void confirm_pastResult_changesNothing() {
    setReliability(maria, 90);
    setReliability(petar, 90);
    long group = createGroupWith(maria, petar);
    String body =
        """
        {"format": "SINGLES", "playedAt": "%s", "side1": [%d], "side2": [%d], "sets": %s}
        """
            .formatted(
                Instant.now().minus(Duration.ofDays(3)),
                userId(maria),
                userId(petar),
                STRAIGHT_SETS);
    MvcTestResult entered = send("POST", ivan, "/api/groups/" + group + "/past-results", body);
    assertThat(entered).hasStatus(201);

    confirm(petar, idOf(entered));

    assertThat(reliabilityOf(maria)).isEqualTo(90);
    assertThat(reliabilityOf(petar)).isEqualTo(90);
    assertThat(eventKindsOf(maria)).isEmpty();
  }

  @Test
  void confirm_sameEventTwice_countsOnce() {
    setReliability(ivan, 90);
    playAndConfirm();
    MatchConfirmedEvent event = events.stream(MatchConfirmedEvent.class).findFirst().orElseThrow();

    transactions.executeWithoutResult(status -> publisher.publishEvent(event));

    assertThat(reliabilityOf(ivan)).isEqualTo(92);
    assertThat(eventKindsOf(ivan)).hasSize(1);
  }

  private void playAndConfirm() {
    long game = game(ivan, Duration.ofHours(-2), maria);
    confirm(maria, enterResult(ivan, game, "null"));
  }

  // Ivan creates the group and is its admin; the others join it with the invite code.
  private long createGroupWith(String... members) {
    MvcTestResult group = send("POST", ivan, "/api/groups", "{\"name\": \"Club\"}");
    assertThat(group).hasStatus(201);
    long id = idOf(group);
    String code =
        jdbc.queryForObject("SELECT invite_code FROM groups WHERE id = ?", String.class, id);
    for (String member : members) {
      assertThat(send("POST", member, "/api/groups/join/" + code, null)).hasStatusOk();
    }
    return id;
  }
}
