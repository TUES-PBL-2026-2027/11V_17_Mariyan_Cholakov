package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.service.AutoConfirmJob;
import bg.deuce.match.service.AutoConfirmService;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.RecordApplicationEvents;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
class AutoConfirmServiceTest extends ScoreAnswerTestBase {

  @Autowired AutoConfirmService autoConfirm;
  @Autowired ApplicationContext context;

  private Instant deadlineOf(long matchId) {
    return jdbc.queryForObject(
            "SELECT confirm_deadline FROM matches WHERE id = ?", Timestamp.class, matchId)
        .toInstant();
  }

  @Test
  void confirmDue_oneMinuteBeforeTheDeadline_leavesTheMatchWaiting() {
    long match = singlesMatch(null);

    int confirmed = autoConfirm.confirmDue(deadlineOf(match).minus(Duration.ofMinutes(1)));

    assertThat(confirmed).isZero();
    assertThat(statusOf(match)).isEqualTo("AWAITING_CONFIRMATION");
    assertThat(confirmedEvents()).isEmpty();
  }

  @Test
  void confirmDue_exactlyAtTheDeadline_confirmsWithoutAPlayer() {
    long match = singlesMatch(null);
    Instant deadline = deadlineOf(match);

    int confirmed = autoConfirm.confirmDue(deadline);

    assertThat(confirmed).isEqualTo(1);
    assertThat(statusOf(match)).isEqualTo("CONFIRMED");
    assertThat(confirmedAtOf(match)).isEqualTo(deadline);
    assertThat(
            jdbc.queryForObject("SELECT confirmed_by FROM matches WHERE id = ?", Long.class, match))
        .isNull();
  }

  @Test
  void confirmDue_aConfirmedAndAVoidedMatch_areLeftAlone() {
    long confirmedByPlayer = singlesMatch(null);
    assertThat(confirm(maria, confirmedByPlayer)).hasStatusOk();
    long voided = singlesMatch(group);
    assertThat(dispute(maria, voided, DIDNT_PLAY)).hasStatusOk();
    int eventsBefore = confirmedEvents().size();
    Instant confirmedAt = confirmedAtOf(confirmedByPlayer);

    int confirmed = autoConfirm.confirmDue(deadlineOf(voided).plus(Duration.ofDays(30)));

    assertThat(confirmed).isZero();
    assertThat(statusOf(voided)).isEqualTo("VOIDED");
    assertThat(statusOf(confirmedByPlayer)).isEqualTo("CONFIRMED");
    assertThat(confirmedAtOf(confirmedByPlayer)).isEqualTo(confirmedAt);
    assertThat(confirmedEvents()).hasSize(eventsBefore);
  }

  @Test
  void confirmDue_aProposalNobodyAnswered_isAcceptedFortyEightHoursAfterTheDispute() {
    long match = singlesMatch(group);
    jdbc.update(
        "UPDATE matches SET confirm_deadline = confirm_deadline - interval '40 hours' WHERE id = ?",
        match);
    Instant entryDeadline = deadlineOf(match);
    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();
    Instant deadline = deadlineOf(match);

    assertThat(deadline).isAfter(entryDeadline.plus(Duration.ofHours(39)));
    assertThat(autoConfirm.confirmDue(deadline.minus(Duration.ofMinutes(1)))).isZero();
    assertThat(statusOf(match)).isEqualTo("DISPUTED");
    assertThat(autoConfirm.confirmDue(deadline)).isEqualTo(1);

    assertThat(statusOf(match)).isEqualTo("RESOLVED");
    assertThat(confirmedAtOf(match)).isEqualTo(deadline);
    assertThat(
            jdbc.queryForMap(
                "SELECT resolution, resolved_by FROM disputes WHERE match_id = ?", match))
        .containsEntry("resolution", "USED_PROPOSAL")
        .containsEntry("resolved_by", null);
    assertThat(confirmedEvents()).hasSize(1);
    assertThat(confirmedEvents().getFirst().winnerSide()).isEqualTo(2);
    assertThat(events.stream(DisputeSettledEvent.class))
        .singleElement()
        .satisfies(event -> assertThat(event.settledById()).isNull());
    assertThat(accept(ivan, match)).hasStatus(409);
  }

  @Test
  void confirmDue_severalDueMatches_confirmsAllAndReturnsTheCount() {
    long first = singlesMatch(null);
    long second = matchEnteredBy(petar, dana, null);
    long third = singlesMatch(group);
    long late = singlesMatch(null);
    jdbc.update(
        "UPDATE matches SET confirm_deadline = confirm_deadline + interval '10 days' WHERE id = ?",
        late);

    int confirmed = autoConfirm.confirmDue(deadlineOf(third).plus(Duration.ofMinutes(1)));

    assertThat(confirmed).isEqualTo(3);
    for (long id : new long[] {first, second, third}) {
      assertThat(statusOf(id)).isEqualTo("CONFIRMED");
    }
    assertThat(statusOf(late)).isEqualTo("AWAITING_CONFIRMATION");
  }

  @Test
  void confirmDue_aMatchThatCannotBeConfirmed_doesNotHoldBackTheOthers() {
    long broken = singlesMatch(group);
    long innocent = singlesMatch(null);
    // Written past the API, which refuses such a score: applying it fails every time.
    jdbc.update(
        "UPDATE matches SET status = 'DISPUTED',"
            + " confirm_deadline = confirm_deadline - interval '1 hour' WHERE id = ?",
        broken);
    jdbc.update(
        "INSERT INTO disputes (match_id, raised_by, reason, proposed_sets)"
            + " VALUES (?, ?, 'WRONG_SCORE', ?::jsonb)",
        broken,
        fixture.userId(maria),
        "[{\"games1\": 6, \"games2\": 7, \"tiebreak1\": 39998, \"tiebreak2\": 40000}]");

    int confirmed = autoConfirm.confirmDue(deadlineOf(innocent));

    assertThat(confirmed).isEqualTo(1);
    assertThat(statusOf(innocent)).isEqualTo("CONFIRMED");
    assertThat(statusOf(broken)).isEqualTo("DISPUTED");
  }

  @Test
  void confirmDue_publishesOneEventPerAutoConfirmedMatchOnly() {
    long first = singlesMatch(null);
    long second = singlesMatch(null);
    long answered = singlesMatch(null);
    assertThat(dispute(maria, answered, DIDNT_PLAY)).hasStatusOk();
    int eventsBefore = confirmedEvents().size();

    autoConfirm.confirmDue(deadlineOf(second).plus(Duration.ofMinutes(1)));

    List<MatchConfirmedEvent> published = confirmedEvents().stream().skip(eventsBefore).toList();
    assertThat(published)
        .extracting(event -> event.matchId())
        .containsExactlyInAnyOrder(first, second);
  }

  @Test
  void confirmDue_calledAgain_confirmsNothingMore() {
    long match = singlesMatch(null);
    Instant due = deadlineOf(match);
    autoConfirm.confirmDue(due);

    assertThat(autoConfirm.confirmDue(due)).isZero();
    assertThat(confirmedEvents()).hasSize(1);
  }

  @Test
  void scheduling_isOffInTests_soNoJobFiresBehindTheirBack() {
    assertThat(context.getBeansOfType(AutoConfirmJob.class)).hasSize(1);
    assertThat(
            context.getBeanNamesForType(
                org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor
                    .class))
        .isEmpty();
  }
}
