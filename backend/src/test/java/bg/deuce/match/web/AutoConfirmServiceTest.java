package bg.deuce.match.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.domain.MatchRules;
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
  void deadline_isFortyEightHoursAfterTheEntry() {
    long match = singlesMatch(null);
    Instant enteredAt =
        jdbc.queryForObject("SELECT created_at FROM matches WHERE id = ?", Timestamp.class, match)
            .toInstant();

    assertThat(Duration.between(enteredAt, deadlineOf(match)))
        .isCloseTo(MatchRules.AUTO_CONFIRM_AFTER, Duration.ofSeconds(5));
  }

  @Test
  void confirmDue_aConfirmedAndADisputedMatch_areLeftAlone() {
    long confirmedByPlayer = singlesMatch(null);
    assertThat(confirm(maria, confirmedByPlayer)).hasStatusOk();
    long disputed = disputedGroupMatch(DIDNT_PLAY);
    int eventsBefore = confirmedEvents().size();
    Instant confirmedAt = confirmedAtOf(confirmedByPlayer);

    int confirmed = autoConfirm.confirmDue(deadlineOf(disputed).plus(Duration.ofDays(30)));

    assertThat(confirmed).isZero();
    assertThat(statusOf(disputed)).isEqualTo("DISPUTED");
    assertThat(statusOf(confirmedByPlayer)).isEqualTo("CONFIRMED");
    assertThat(confirmedAtOf(confirmedByPlayer)).isEqualTo(confirmedAt);
    assertThat(confirmedEvents()).hasSize(eventsBefore);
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
