package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.MatchConfirmedEvent;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
class DisputeAnswerControllerTest extends ScoreAnswerTestBase {

  private static final String PROPOSAL_SIDE1_WINS_BIGGER =
      "{\"reason\": \"WRONG_SCORE\", \"proposedSets\":"
          + " [{\"games1\": 6, \"games2\": 0}, {\"games1\": 6, \"games2\": 1}]}";

  @ParameterizedTest
  @ValueSource(strings = {"accept", "reject"})
  void answer_withoutToken_returnsUnauthorized(String answer) {
    assertThat(mvc.post().uri("/api/matches/1/dispute/" + answer).exchange()).hasStatus(401);
  }

  @Test
  void accept_byTheOtherSide_takesTheProposedScoreAndCountsTheMatch() {
    long match = disputedGroupMatch();

    MvcTestResult response = accept(ivan, match);

    assertThat(response).hasStatusOk();
    var json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("RESOLVED");
    json.extractingPath("$.winnerSide").isEqualTo(2);
    json.extractingPath("$.sets[0].games1").isEqualTo(2);
    json.extractingPath("$.sets[1].games2").isEqualTo(6);
    json.extractingPath("$.canAnswerDispute").isEqualTo(false);
    json.extractingPath("$.dispute.resolution").isEqualTo("USED_PROPOSAL");
    assertThat(resolvedBy(match)).isEqualTo(fixture.userId(ivan));
    assertThat(confirmedEvents()).hasSize(1);
    MatchConfirmedEvent event = confirmedEvents().getFirst();
    assertThat(event.winnerSide()).isEqualTo(2);
    assertThat(event.confirmedAt()).isEqualTo(confirmedAtOf(match));
  }

  @Test
  void reject_byTheOtherSide_voidsTheMatch() {
    long match = disputedGroupMatch();

    MvcTestResult response = reject(ivan, match);

    assertThat(response).hasStatusOk();
    var json = assertThat(response).bodyJson();
    json.extractingPath("$.status").isEqualTo("VOIDED");
    json.extractingPath("$.sets[0].games1").isEqualTo(6);
    json.extractingPath("$.confirmedAt").isNull();
    json.extractingPath("$.dispute.resolution").isEqualTo("VOIDED");
    assertThat(resolvedBy(match)).isEqualTo(fixture.userId(ivan));
    assertThat(confirmedEvents()).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(strings = {"accept", "reject"})
  void answer_inDoubles_isForEitherPartnerOfTheSideAcrossFromTheDisputer(String answer) {
    long match = doublesMatch();
    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();

    assertThat(answer(answer, maria, match)).hasStatus(403);
    assertThat(answer(answer, dana, match)).hasStatus(403);
    assertThat(answer(answer, petar, match)).hasStatusOk();

    assertThat(statusOf(match)).isNotEqualTo("DISPUTED");
  }

  @ParameterizedTest
  @ValueSource(strings = {"accept", "reject"})
  void answer_byAnyoneElse_isRefused(String answer) {
    long match = disputedGroupMatch();

    assertRefused(answer(answer, maria, match), 403);
    assertRefused(answer(answer, admin, match), 403);
    assertRefused(answer(answer, member, match), 403);
    assertRefused(answer(answer, outsider, match), 404);
    assertRefused(answer(answer, ivan, 999_999L), 404);
    assertThat(statusOf(match)).isEqualTo("DISPUTED");
    assertThat(answer(answer, member, match))
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("Only a player from the other side can accept or reject the proposed score");
  }

  @Test
  void canAnswerDispute_isTrueForTheSideThatHasToAnswerOnly() {
    long match = disputedGroupMatch();

    assertThat(canAnswerDispute(ivan, match)).isTrue();
    assertThat(canAnswerDispute(maria, match)).isFalse();
    assertThat(canAnswerDispute(admin, match)).isFalse();
    assertThat(canAnswerDispute(member, match)).isFalse();
  }

  @ParameterizedTest
  @ValueSource(booleans = {true, false})
  void accept_aPastResultDisputedByEitherSide_takesTheProposalFromSideOnesView(
      boolean sideOneDisputes) {
    long match = pastResult();
    String disputer = sideOneDisputes ? ivan : maria;
    String answerer = sideOneDisputes ? maria : ivan;
    assertThat(dispute(disputer, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();

    assertThat(accept(disputer, match)).hasStatus(403);
    assertThat(accept(admin, match)).hasStatus(403);
    MvcTestResult response = accept(answerer, match);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.winnerSide").isEqualTo(2);
    assertThat(response).bodyJson().extractingPath("$.sets[0].games2").isEqualTo(6);
  }

  @Test
  void accept_aProposalWithTheSameWinner_keepsTheWinner() {
    long match = singlesMatch(group);
    assertThat(dispute(maria, match, PROPOSAL_SIDE1_WINS_BIGGER)).hasStatusOk();

    assertThat(accept(ivan, match)).bodyJson().extractingPath("$.winnerSide").isEqualTo(1);
  }

  @Test
  void answer_aSecondOne_returnsConflictAndCountsOnce() {
    long match = disputedGroupMatch();
    assertThat(accept(ivan, match)).hasStatusOk();

    assertThat(accept(ivan, match)).hasStatus(409);
    assertThat(reject(ivan, match)).hasStatus(409);

    assertThat(statusOf(match)).isEqualTo("RESOLVED");
    assertThat(confirmedEvents()).hasSize(1);
  }

  @ParameterizedTest
  @ValueSource(strings = {"accept", "reject"})
  void answer_aMatchThatWasNeverDisputed_returnsConflict(String answer) {
    long match = singlesMatch(group);

    assertThat(answer(answer, maria, match)).hasStatus(409);
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void acceptAndReject_atTheSameTime_oneSucceedsAndTheOtherGetsConflict() throws Exception {
    long match = disputedGroupMatch();
    var start = new CountDownLatch(1);
    try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
      Future<Integer> accepting = threads.submit(() -> statusAfter(start, "accept", match));
      Future<Integer> rejecting = threads.submit(() -> statusAfter(start, "reject", match));
      start.countDown();

      assertThat(List.of(accepting.get(), rejecting.get())).containsExactlyInAnyOrder(200, 409);
    }
    assertThat(statusOf(match)).isIn("RESOLVED", "VOIDED");
  }

  private int statusAfter(CountDownLatch start, String answer, long match)
      throws InterruptedException {
    start.await();
    return answer(answer, ivan, match).getResponse().getStatus();
  }

  private MvcTestResult answer(String answer, String token, long match) {
    return answer.equals("accept") ? accept(token, match) : reject(token, match);
  }

  private static void assertRefused(MvcTestResult response, int status) {
    assertThat(response).hasStatus(status);
  }

  private long pastResult() {
    MvcTestResult entered =
        fixture.enterPastResult(
            admin,
            group,
            "SINGLES",
            Instant.now().minus(Duration.ofDays(3)),
            "[" + fixture.userId(ivan) + "]",
            "[" + fixture.userId(maria) + "]");
    assertThat(entered).hasStatus(201);
    return ResultFixture.idOf(entered);
  }

  private boolean canAnswerDispute(String token, long match) {
    MvcTestResult read = fixture.send("GET", token, "/api/matches/" + match, null);
    return (boolean) assertThat(read).bodyJson().extractingPath("$.canAnswerDispute").actual();
  }

  private long resolvedBy(long match) {
    return jdbc.queryForObject(
        "SELECT resolved_by FROM disputes WHERE match_id = ?", Long.class, match);
  }
}
