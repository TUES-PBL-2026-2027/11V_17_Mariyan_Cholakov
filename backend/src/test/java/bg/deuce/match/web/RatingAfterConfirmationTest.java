package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.service.AutoConfirmService;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.support.TransactionTemplate;

/** Ratings move after the commit of a confirmed match, so these go through the real HTTP path. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
class RatingAfterConfirmationTest extends ScoreAnswerTestBase {

  @Autowired AutoConfirmService autoConfirm;
  @Autowired ApplicationEventPublisher publisher;
  @Autowired TransactionTemplate transactions;

  @Test
  void onMatchConfirmed_singles_updatesBothRatings() {
    long match = singlesMatch(null);

    assertThat(confirm(maria, match)).hasStatusOk();

    MvcTestResult winner = historyOf(ivan);
    MvcTestResult loser = historyOf(maria);
    assertThat(winner).hasStatusOk();
    assertThat(number(winner, "$.ratedMatches")).isEqualTo(1);
    assertThat(number(loser, "$.ratedMatches")).isEqualTo(1);
    assertThat(number(winner, "$.entries.length()")).isEqualTo(1);
    assertThat(number(loser, "$.entries.length()")).isEqualTo(1);
    assertThat(number(winner, "$.entries[0].matchId")).isEqualTo(match);
    assertThat(number(winner, "$.entries[0].change")).isPositive();
    assertThat(number(loser, "$.entries[0].change")).isNegative();
    assertThat(number(winner, "$.rating"))
        .isGreaterThan(number(winner, "$.entries[0].ratingBefore"));
    assertThat(number(loser, "$.rating")).isLessThan(number(loser, "$.entries[0].ratingBefore"));
    assertThat(assertThat(winner).bodyJson().extractingPath("$.entries[0].ratedAt").actual())
        .isNotNull();
  }

  @Test
  void onMatchConfirmed_doubles_changesNoRatingAndWritesNoHistory() {
    long match = doublesMatch();

    assertThat(confirm(maria, match)).hasStatusOk();

    for (String player : new String[] {ivan, maria, petar, dana}) {
      assertThat(number(historyOf(player), "$.ratedMatches")).isZero();
      assertThat(number(historyOf(player), "$.entries.length()")).isZero();
    }
    assertThat(historyRows()).isZero();
  }

  @Test
  void onMatchConfirmed_disputeAccepted_ratesTheProposedScore() {
    long match = disputedGroupMatch();
    assertThat(historyRows()).isZero();

    assertThat(accept(ivan, match)).hasStatusOk();

    assertThat(number(historyOf(maria), "$.entries[0].change")).isPositive();
    assertThat(number(historyOf(ivan), "$.entries[0].change")).isNegative();
  }

  @Test
  void onMatchConfirmed_disputeRejected_doesNotRateTheMatch() {
    long match = disputedGroupMatch();

    assertThat(reject(ivan, match)).hasStatusOk();

    assertThat(number(historyOf(ivan), "$.ratedMatches")).isZero();
    assertThat(historyRows()).isZero();
  }

  @Test
  void onMatchConfirmed_autoConfirm_ratesTheMatch() {
    long match = singlesMatch(null);
    Instant deadline =
        jdbc.queryForObject(
                "SELECT confirm_deadline FROM matches WHERE id = ?", Timestamp.class, match)
            .toInstant();

    autoConfirm.confirmDue(deadline.plus(Duration.ofMinutes(1)));

    assertThat(number(historyOf(ivan), "$.ratedMatches")).isEqualTo(1);
    assertThat(number(historyOf(maria), "$.ratedMatches")).isEqualTo(1);
  }

  @Test
  void onMatchConfirmed_proposalNobodyAnswered_ratesTheProposedScore() {
    long match = disputedGroupMatch();

    autoConfirm.confirmDue(Instant.now().plus(Duration.ofHours(49)));

    assertThat(number(historyOf(maria), "$.entries[0].change")).isPositive();
    assertThat(number(historyOf(ivan), "$.entries[0].change")).isNegative();
  }

  @Test
  void onMatchConfirmed_sameEventTwice_ratesTheMatchOnce() {
    long match = singlesMatch(null);
    assertThat(confirm(maria, match)).hasStatusOk();
    MatchConfirmedEvent event = confirmedEvents().getFirst();

    transactions.executeWithoutResult(status -> publisher.publishEvent(event));

    assertThat(number(historyOf(ivan), "$.ratedMatches")).isEqualTo(1);
    assertThat(number(historyOf(maria), "$.ratedMatches")).isEqualTo(1);
    assertThat(historyRows()).isEqualTo(2);
  }

  @Test
  void history_isInTheOrderTheRatingsMoved_notTheOrderTheTransactionsBegan() {
    long first = singlesMatch(null);
    long second = singlesMatch(null);
    assertThat(confirm(maria, first)).hasStatusOk();
    assertThat(confirm(maria, second)).hasStatusOk();
    // A transaction that began earlier but locked the ratings later has the older created_at.
    jdbc.update(
        "UPDATE rating_history SET created_at = created_at - interval '1 day' WHERE match_id = ?",
        second);

    MvcTestResult history = historyOf(ivan);

    assertThat(number(history, "$.entries[0].matchId")).isEqualTo(first);
    assertThat(number(history, "$.entries[1].matchId")).isEqualTo(second);
  }

  @Test
  void ratingHistory_ofAnotherPlayer_leavesOutTheMatchIds() {
    long match = singlesMatch(null);
    assertThat(confirm(maria, match)).hasStatusOk();

    MvcTestResult history = historyOf(ivan, maria);

    assertThat(history).hasStatusOk();
    assertThat(history)
        .bodyJson()
        .extractingPath("$.entries[0]")
        .asMap()
        .containsEntry("matchId", null)
        .containsKeys("ratingBefore", "ratingAfter", "change", "ratedAt");
    assertThat(number(history, "$.ratedMatches")).isEqualTo(1);
  }

  private MvcTestResult historyOf(String player) {
    return historyOf(player, player);
  }

  private MvcTestResult historyOf(String player, String viewer) {
    return fixture.send(
        "GET", viewer, "/api/players/" + fixture.userId(player) + "/rating-history", null);
  }

  private int historyRows() {
    return jdbc.queryForObject("SELECT count(*) FROM rating_history", Integer.class);
  }

  private double number(MvcTestResult result, String path) {
    return ((Number) assertThat(result).bodyJson().extractingPath(path).actual()).doubleValue();
  }
}
