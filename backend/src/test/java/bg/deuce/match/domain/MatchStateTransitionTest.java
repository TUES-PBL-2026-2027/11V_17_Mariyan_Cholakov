package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.function.Consumer;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

class MatchStateTransitionTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Instant DEADLINE = NOW.plus(MatchRules.AUTO_CONFIRM_AFTER);
  private static final Long ENTERER = 1L;
  private static final Long OPPONENT = 2L;
  private static final Score SIDE1_WINS = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));
  private static final Score SIDE2_WINS = Score.of(List.of(MatchSet.of(2, 6), MatchSet.of(4, 6)));

  private enum Action {
    CONFIRM(match -> match.confirm(OPPONENT, NOW)),
    DISPUTE(match -> match.dispute(OPPONENT, NOW)),
    AUTO_CONFIRM(match -> match.autoConfirm(DEADLINE)),
    RESOLVE(match -> match.resolve(null, NOW)),
    VOID(Match::voidMatch);

    private final Consumer<Match> run;

    Action(Consumer<Match> run) {
      this.run = run;
    }
  }

  static Stream<Arguments> table() {
    return Stream.of(
        row(MatchStatus.AWAITING_CONFIRMATION, Action.CONFIRM, MatchStatus.CONFIRMED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.DISPUTE, MatchStatus.DISPUTED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.AUTO_CONFIRM, MatchStatus.CONFIRMED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.RESOLVE, null),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.VOID, null),
        row(MatchStatus.CONFIRMED, Action.CONFIRM, null),
        row(MatchStatus.CONFIRMED, Action.DISPUTE, null),
        row(MatchStatus.CONFIRMED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.CONFIRMED, Action.RESOLVE, null),
        row(MatchStatus.CONFIRMED, Action.VOID, null),
        row(MatchStatus.DISPUTED, Action.CONFIRM, null),
        row(MatchStatus.DISPUTED, Action.DISPUTE, null),
        row(MatchStatus.DISPUTED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.DISPUTED, Action.RESOLVE, MatchStatus.RESOLVED),
        row(MatchStatus.DISPUTED, Action.VOID, MatchStatus.VOIDED),
        row(MatchStatus.RESOLVED, Action.CONFIRM, null),
        row(MatchStatus.RESOLVED, Action.DISPUTE, null),
        row(MatchStatus.RESOLVED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.RESOLVED, Action.RESOLVE, null),
        row(MatchStatus.RESOLVED, Action.VOID, null),
        row(MatchStatus.VOIDED, Action.CONFIRM, null),
        row(MatchStatus.VOIDED, Action.DISPUTE, null),
        row(MatchStatus.VOIDED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.VOIDED, Action.RESOLVE, null),
        row(MatchStatus.VOIDED, Action.VOID, null));
  }

  private static Arguments row(MatchStatus from, Action action, MatchStatus expected) {
    return Arguments.of(from, action, expected);
  }

  @ParameterizedTest(name = "{0} + {1} -> {2}")
  @MethodSource("table")
  void transition_everyStatusAndAction_followsTheTable(
      MatchStatus from, Action action, MatchStatus expected) {
    Match match = matchIn(from);

    if (expected == null) {
      assertThatThrownBy(() -> action.run.accept(match))
          .isInstanceOf(IllegalMatchTransitionException.class)
          .hasMessageContaining(from.name());
      assertThat(match.getStatus()).isEqualTo(from);
    } else {
      action.run.accept(match);
      assertThat(match.getStatus()).isEqualTo(expected);
    }
  }

  @Test
  void table_hasEveryCellOnce() {
    assertThat(table().count()).isEqualTo(MatchStatus.values().length * Action.values().length);
  }

  @Test
  void confirm_byTheEnterer_throws() {
    Match match = awaiting();

    assertThatThrownBy(() -> match.confirm(ENTERER, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
    assertThat(match.getStatus()).isEqualTo(MatchStatus.AWAITING_CONFIRMATION);
  }

  @Test
  void confirm_byTheEnterersDoublesPartner_throws() {
    var match = Match.record(doubles(ENTERER), NOW);

    assertThatThrownBy(() -> match.confirm(5L, NOW)).isInstanceOf(CannotAnswerScoreException.class);
    assertThatThrownBy(() -> match.dispute(5L, NOW)).isInstanceOf(CannotAnswerScoreException.class);
  }

  @Test
  void confirm_byAnOpponentInDoubles_confirms() {
    var match = Match.record(doubles(ENTERER), NOW);

    match.confirm(3L, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
  }

  @Test
  void confirmAndDispute_byANonPlayer_throw() {
    Match match = awaiting();

    assertThatThrownBy(() -> match.confirm(99L, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
    assertThatThrownBy(() -> match.dispute(99L, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
  }

  @Test
  void confirm_byANonPlayerWhenAlreadyConfirmed_throwsIllegalTransition() {
    Match match = matchIn(MatchStatus.CONFIRMED);

    assertThatThrownBy(() -> match.confirm(99L, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class);
  }

  @Test
  void confirm_twice_throws() {
    Match match = awaiting();
    match.confirm(OPPONENT, NOW);

    assertThatThrownBy(() -> match.confirm(OPPONENT, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class)
        .hasMessage("Cannot confirm a match that is CONFIRMED");
  }

  @Test
  void dispute_confirmedMatch_throws() {
    Match match = matchIn(MatchStatus.CONFIRMED);

    assertThatThrownBy(() -> match.dispute(OPPONENT, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class);
  }

  @Test
  void confirm_setsWhoAndWhen() {
    Match match = awaiting();

    match.confirm(OPPONENT, NOW.plusSeconds(60));

    assertThat(match.getConfirmedBy()).isEqualTo(OPPONENT);
    assertThat(match.getConfirmedAt()).isEqualTo(NOW.plusSeconds(60));
    assertThat(match.isConfirmed()).isTrue();
  }

  @Test
  void autoConfirm_oneMinuteBeforeTheDeadline_throws() {
    Match match = awaiting();

    assertThatThrownBy(() -> match.autoConfirm(DEADLINE.minus(Duration.ofMinutes(1))))
        .isInstanceOf(IllegalMatchTransitionException.class)
        .hasMessageContaining("deadline");
    assertThat(match.getStatus()).isEqualTo(MatchStatus.AWAITING_CONFIRMATION);
  }

  @Test
  void autoConfirm_atExactlyFortyEightHours_confirmsWithoutAConfirmer() {
    Match match = awaiting();

    match.autoConfirm(NOW.plus(Duration.ofHours(48)));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(match.getConfirmedBy()).isNull();
    assertThat(match.getConfirmedAt()).isEqualTo(DEADLINE);
  }

  @Test
  void autoConfirm_afterTheDeadline_confirms() {
    Match match = awaiting();

    match.autoConfirm(DEADLINE.plus(Duration.ofHours(5)));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
  }

  @Test
  void dispute_byTheOpponent_isNotConfirmedYet() {
    Match match = matchIn(MatchStatus.DISPUTED);

    assertThat(match.isConfirmed()).isFalse();
    assertThat(match.getConfirmedAt()).isNull();
  }

  @Test
  void resolve_withCorrectedScore_replacesSetsAndFlipsWinner() {
    Match match = matchIn(MatchStatus.DISPUTED);

    match.resolve(SIDE2_WINS, NOW.plusSeconds(30));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(match.score()).isEqualTo(SIDE2_WINS);
    assertThat(match.getWinnerSide()).isEqualTo(2);
    assertThat(match.getConfirmedAt()).isEqualTo(NOW.plusSeconds(30));
    assertThat(match.getConfirmedBy()).isNull();
    assertThat(match.isConfirmed()).isTrue();
  }

  @Test
  void resolve_keepingTheScore_keepsSetsAndWinner() {
    Match match = matchIn(MatchStatus.DISPUTED);

    match.resolve(null, NOW);

    assertThat(match.score()).isEqualTo(SIDE1_WINS);
    assertThat(match.getWinnerSide()).isEqualTo(1);
    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
  }

  @Test
  void voidMatch_disputedMatch_hasNoConfirmedAtAndDoesNotCount() {
    Match match = matchIn(MatchStatus.DISPUTED);

    match.voidMatch();

    assertThat(match.getStatus()).isEqualTo(MatchStatus.VOIDED);
    assertThat(match.getConfirmedAt()).isNull();
    assertThat(match.isConfirmed()).isFalse();
  }

  @Test
  void confirm_adminEnteredMatch_eitherSideCanConfirm() {
    var first = Match.record(adminEntered(), NOW);
    var second = Match.record(adminEntered(), NOW);

    first.confirm(ENTERER, NOW);
    second.confirm(OPPONENT, NOW);

    assertThat(first.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(second.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
  }

  @Test
  void transition_storesTimeInMicroseconds() {
    Match match = awaiting();

    match.confirm(OPPONENT, Instant.parse("2026-12-20T11:00:00.123456789Z"));

    assertThat(match.getConfirmedAt()).isEqualTo(Instant.parse("2026-12-20T11:00:00.123456Z"));
  }

  static Match matchIn(MatchStatus status) {
    Match match = awaiting();
    switch (status) {
      case AWAITING_CONFIRMATION -> {}
      case CONFIRMED -> match.confirm(OPPONENT, NOW);
      case DISPUTED -> match.dispute(OPPONENT, NOW);
      case RESOLVED -> {
        match.dispute(OPPONENT, NOW);
        match.resolve(null, NOW);
      }
      case VOIDED -> {
        match.dispute(OPPONENT, NOW);
        match.voidMatch();
      }
    }
    return match;
  }

  private static Match awaiting() {
    return Match.record(
        new NewMatch(
            MatchSource.PAST_RESULT,
            null,
            null,
            MatchFormat.SINGLES,
            NOW.minus(Duration.ofHours(2)),
            ENTERER,
            List.of(ENTERER),
            List.of(OPPONENT),
            SIDE1_WINS),
        NOW);
  }

  private static NewMatch doubles(Long enteredBy) {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.DOUBLES,
        NOW.minus(Duration.ofHours(2)),
        enteredBy,
        List.of(1L, 5L),
        List.of(3L, 4L),
        SIDE1_WINS);
  }

  private static NewMatch adminEntered() {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.SINGLES,
        NOW.minus(Duration.ofHours(2)),
        99L,
        List.of(ENTERER),
        List.of(OPPONENT),
        SIDE1_WINS);
  }
}
