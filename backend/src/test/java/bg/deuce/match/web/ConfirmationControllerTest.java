package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.MatchConfirmedEvent;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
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
class ConfirmationControllerTest extends ScoreAnswerTestBase {

  @Test
  void confirm_withoutToken_returnsUnauthorized() {
    assertThat(mvc.post().uri("/api/matches/1/confirm").exchange()).hasStatus(401);
  }

  @Test
  void confirm_byTheOpponent_confirmsTheMatch() {
    long match = singlesMatch(null);

    MvcTestResult response = confirm(maria, match);

    assertThat(response).hasStatusOk();
    AbstractJsonContentAssert<?> json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("CONFIRMED");
    json.extractingPath("$.canAnswer").isEqualTo(false);
    json.extractingPath("$.confirmedAt").isNotNull();
    json.extractingPath("$.dispute").isNull();
    assertThat(
            jdbc.queryForObject("SELECT confirmed_by FROM matches WHERE id = ?", Long.class, match))
        .isEqualTo(fixture.userId(maria));
  }

  @Test
  void confirm_byTheEnterer_returnsForbidden() {
    long match = singlesMatch(null);

    assertThat(confirm(ivan, match)).hasStatus(403);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
    assertThat(confirmedEvents()).isEmpty();
  }

  @Test
  void confirm_byTheEnterersDoublesPartner_returnsForbidden() {
    long match = doublesMatch();

    assertThat(confirm(petar, match)).hasStatus(403);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void confirm_byAnOpponentInDoubles_confirmsTheMatch() {
    long match = doublesMatch();

    assertThat(confirm(dana, match)).hasStatusOk();
    assertThat(statusOf(match)).isEqualTo("CONFIRMED");
  }

  @Test
  void confirm_byAGroupMemberWhoDidNotPlay_returnsForbidden() {
    long match = singlesMatch(group);

    assertThat(confirm(member, match)).hasStatus(403);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void confirm_byAnOutsider_returnsNotFound() {
    long match = singlesMatch(group);

    assertThat(confirm(outsider, match)).hasStatus(404);
    assertThat(confirm(maria, 999_999L)).hasStatus(404);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void confirm_twice_returnsConflictAndPublishesOnce() {
    long match = singlesMatch(null);
    assertThat(confirm(maria, match)).hasStatusOk();

    assertThat(confirm(maria, match)).hasStatus(409);

    assertThat(confirmedEvents()).hasSize(1);
  }

  @Test
  void confirm_publishesTheEventWithEverythingRatingNeeds() {
    long match = singlesMatch(null);

    assertThat(confirm(maria, match)).hasStatusOk();

    MatchConfirmedEvent event = confirmedEvents().getFirst();
    assertThat(event.matchId()).isEqualTo(match);
    assertThat(event.format()).isEqualTo("SINGLES");
    assertThat(event.side1()).containsExactly(fixture.userId(ivan));
    assertThat(event.side2()).containsExactly(fixture.userId(maria));
    assertThat(event.winnerSide()).isEqualTo(1);
    assertThat(event.confirmedAt()).isEqualTo(confirmedAtOf(match));
  }

  @Test
  void confirm_aDoublesMatch_publishesBothPlayersOfEachSide() {
    long match = doublesMatch();

    assertThat(confirm(maria, match)).hasStatusOk();

    MatchConfirmedEvent event = confirmedEvents().getFirst();
    assertThat(event.format()).isEqualTo("DOUBLES");
    assertThat(event.side1())
        .containsExactlyInAnyOrder(fixture.userId(ivan), fixture.userId(petar));
    assertThat(event.side2())
        .containsExactlyInAnyOrder(fixture.userId(maria), fixture.userId(dana));
  }

  @Test
  void confirmAndDispute_atTheSameTime_oneSucceedsAndTheOtherGetsConflict()
      throws InterruptedException, ExecutionException {
    long match = singlesMatch(group);
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      Future<Integer> confirming =
          pool.submit(() -> {
            start.await();
            return confirm(maria, match).getResponse().getStatus();
          });
      Future<Integer> disputing =
          pool.submit(() -> {
            start.await();
            return dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL).getResponse().getStatus();
          });
      start.countDown();

      assertThat(List.of(confirming.get(), disputing.get())).containsExactlyInAnyOrder(200, 409);
      assertThat(statusOf(match)).isIn("CONFIRMED", "DISPUTED");
    } finally {
      pool.shutdownNow();
    }
  }
}
