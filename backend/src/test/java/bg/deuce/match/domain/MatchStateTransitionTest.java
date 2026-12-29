package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

class MatchStateTransitionTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Instant DEADLINE = NOW.plus(MatchRules.AUTO_CONFIRM_AFTER);
  private static final long OPPONENT_ID = 2L;
  private static final long OUTSIDER_ID = 99L;
  private static final Long ENTERER = 1L;
  private static final Long OPPONENT = OPPONENT_ID;
  private static final Long ADMIN = OUTSIDER_ID;
  private static final Score SIDE1_WINS = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));
  private static final Score SIDE2_WINS = Score.of(List.of(MatchSet.of(2, 6), MatchSet.of(4, 6)));
  private static final DisputeReport WRONG_SCORE =
      new DisputeReport(DisputeReason.WRONG_SCORE, null, SIDE2_WINS);
  private static final DisputeReport NOT_PLAYED =
      new DisputeReport(DisputeReason.DIDNT_PLAY, null, null);

  private enum Action {
    CONFIRM((match, dispute) -> match.confirm(OPPONENT, NOW)),
    DISPUTE((match, dispute) -> match.dispute(OPPONENT, WRONG_SCORE, NOW)),
    AUTO_CONFIRM((match, dispute) -> match.autoConfirm(dispute, DEADLINE)),
    ACCEPT((match, dispute) -> match.acceptDispute(dispute, ENTERER, NOW)),
    REJECT((match, dispute) -> match.rejectDispute(dispute, ENTERER, NOW));

    private final BiConsumer<Match, Dispute> run;

    Action(BiConsumer<Match, Dispute> run) {
      this.run = run;
    }
  }

  /** A match and the dispute about it, if it got one. */
  private record Disputable(Match match, Dispute dispute) {}

  static Stream<Arguments> table() {
    return Stream.of(
        row(MatchStatus.AWAITING_CONFIRMATION, Action.CONFIRM, MatchStatus.CONFIRMED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.DISPUTE, MatchStatus.DISPUTED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.AUTO_CONFIRM, MatchStatus.CONFIRMED),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.ACCEPT, null),
        row(MatchStatus.AWAITING_CONFIRMATION, Action.REJECT, null),
        row(MatchStatus.CONFIRMED, Action.CONFIRM, null),
        row(MatchStatus.CONFIRMED, Action.DISPUTE, null),
        row(MatchStatus.CONFIRMED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.CONFIRMED, Action.ACCEPT, null),
        row(MatchStatus.CONFIRMED, Action.REJECT, null),
        row(MatchStatus.DISPUTED, Action.CONFIRM, null),
        row(MatchStatus.DISPUTED, Action.DISPUTE, null),
        row(MatchStatus.DISPUTED, Action.AUTO_CONFIRM, MatchStatus.RESOLVED),
        row(MatchStatus.DISPUTED, Action.ACCEPT, MatchStatus.RESOLVED),
        row(MatchStatus.DISPUTED, Action.REJECT, MatchStatus.VOIDED),
        row(MatchStatus.RESOLVED, Action.CONFIRM, null),
        row(MatchStatus.RESOLVED, Action.DISPUTE, null),
        row(MatchStatus.RESOLVED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.RESOLVED, Action.ACCEPT, null),
        row(MatchStatus.RESOLVED, Action.REJECT, null),
        row(MatchStatus.VOIDED, Action.CONFIRM, null),
        row(MatchStatus.VOIDED, Action.DISPUTE, null),
        row(MatchStatus.VOIDED, Action.AUTO_CONFIRM, null),
        row(MatchStatus.VOIDED, Action.ACCEPT, null),
        row(MatchStatus.VOIDED, Action.REJECT, null));
  }

  private static Arguments row(MatchStatus from, Action action, MatchStatus expected) {
    return Arguments.of(from, action, expected);
  }

  @ParameterizedTest(name = "{0} + {1} -> {2}")
  @MethodSource("table")
  void transition_everyStatusAndAction_followsTheTable(
      MatchStatus from, Action action, MatchStatus expected) {
    Disputable subject = disputableIn(from);
    Match match = subject.match();

    if (expected == null) {
      assertThatThrownBy(() -> action.run.accept(match, subject.dispute()))
          .isInstanceOf(IllegalMatchTransitionException.class)
          .hasMessageContaining(from.name());
      assertThat(match.getStatus()).isEqualTo(from);
    } else {
      action.run.accept(match, subject.dispute());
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
    assertThatThrownBy(() -> match.dispute(5L, WRONG_SCORE, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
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
    assertThatThrownBy(() -> match.dispute(99L, WRONG_SCORE, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
  }

  @Test
  void confirm_byANonPlayerWhenAlreadyConfirmed_throwsIllegalTransition() {
    Match match = disputableIn(MatchStatus.CONFIRMED).match();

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
  void confirm_setsWhoAndWhen() {
    Match match = awaiting();

    match.confirm(OPPONENT, NOW.plusSeconds(60));

    assertThat(match.getConfirmedBy()).isEqualTo(OPPONENT);
    assertThat(match.getConfirmedAt()).isEqualTo(NOW.plusSeconds(60));
    assertThat(match.getStatus().counts()).isTrue();
  }

  @Test
  void autoConfirm_oneMinuteBeforeTheDeadline_throws() {
    Match match = awaiting();

    assertThatThrownBy(() -> match.autoConfirm(null, DEADLINE.minus(Duration.ofMinutes(1))))
        .isInstanceOf(IllegalMatchTransitionException.class)
        .hasMessageContaining("deadline");
    assertThat(match.getStatus()).isEqualTo(MatchStatus.AWAITING_CONFIRMATION);
  }

  @Test
  void autoConfirm_atExactlyFortyEightHours_confirmsWithoutAConfirmer() {
    Match match = awaiting();

    match.autoConfirm(null, NOW.plus(Duration.ofHours(48)));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(match.getConfirmedBy()).isNull();
    assertThat(match.getConfirmedAt()).isEqualTo(DEADLINE);
  }

  @Test
  void autoConfirm_afterTheDeadline_confirms() {
    Match match = awaiting();

    match.autoConfirm(null, DEADLINE.plus(Duration.ofHours(5)));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
  }

  @Test
  void dispute_withAProposal_waitsFortyEightHoursFromTheDispute() {
    Match match = awaiting();
    Instant later = NOW.plus(Duration.ofHours(30));

    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, later);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.DISPUTED);
    assertThat(match.getConfirmDeadline()).isEqualTo(later.plus(Duration.ofHours(48)));
    assertThat(match.getConfirmedAt()).isNull();
    assertThat(dispute.isResolved()).isFalse();
  }

  @Test
  void dispute_thatTheMatchWasNotPlayed_voidsItAtOnce() {
    Match match = awaiting();

    Dispute dispute = match.dispute(OPPONENT, NOT_PLAYED, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.VOIDED);
    assertThat(dispute.getResolution()).isEqualTo(DisputeResolution.VOIDED);
    assertThat(dispute.getResolvedBy()).isNull();
    assertThat(dispute.getResolvedAt()).isEqualTo(NOW);
  }

  @Test
  void accept_takesTheProposedScoreAndItsWinner() {
    Match match = awaiting();
    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, NOW);

    match.acceptDispute(dispute, ENTERER, NOW.plusSeconds(30));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(match.score()).isEqualTo(SIDE2_WINS);
    assertThat(match.getWinnerSide()).isEqualTo(2);
    assertThat(match.getConfirmedAt()).isEqualTo(NOW.plusSeconds(30));
    assertThat(match.getConfirmedBy()).isNull();
    assertThat(match.getStatus().counts()).isTrue();
    assertThat(dispute.getResolution()).isEqualTo(DisputeResolution.USED_PROPOSAL);
    assertThat(dispute.getResolvedBy()).isEqualTo(ENTERER);
    assertThat(dispute.getResolvedAt()).isEqualTo(NOW.plusSeconds(30));
  }

  @Test
  void reject_voidsTheMatchAndKeepsWhatWasEntered() {
    Match match = awaiting();
    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, NOW);

    match.rejectDispute(dispute, ENTERER, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.VOIDED);
    assertThat(match.score()).isEqualTo(SIDE1_WINS);
    assertThat(match.getConfirmedAt()).isNull();
    assertThat(match.getStatus().counts()).isFalse();
    assertThat(dispute.getResolution()).isEqualTo(DisputeResolution.VOIDED);
    assertThat(dispute.getResolvedBy()).isEqualTo(ENTERER);
  }

  @Test
  void autoConfirm_aProposalNobodyAnswered_isDueFortyEightHoursAfterTheDispute() {
    Match match = awaiting();
    Instant disputedAt = NOW.plus(Duration.ofHours(10));
    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, disputedAt);

    Instant tooEarly = disputedAt.plus(Duration.ofHours(47).plusMinutes(59));
    assertThatThrownBy(() -> match.autoConfirm(dispute, tooEarly))
        .isInstanceOf(IllegalMatchTransitionException.class)
        .hasMessageContaining("deadline");
    match.autoConfirm(dispute, disputedAt.plus(Duration.ofHours(48)));

    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(match.score()).isEqualTo(SIDE2_WINS);
    assertThat(dispute.getResolution()).isEqualTo(DisputeResolution.USED_PROPOSAL);
    assertThat(dispute.getResolvedBy()).isNull();
  }

  @ParameterizedTest
  @ValueSource(longs = {OPPONENT_ID, OUTSIDER_ID})
  void acceptAndReject_byTheDisputerOrSomeoneWhoDidNotPlay_throw(long userId) {
    Match match = awaiting();
    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, NOW);

    assertThatThrownBy(() -> match.acceptDispute(dispute, userId, NOW))
        .isInstanceOf(CannotAnswerDisputeException.class);
    assertThatThrownBy(() -> match.rejectDispute(dispute, userId, NOW))
        .isInstanceOf(CannotAnswerDisputeException.class);
    assertThat(match.getStatus()).isEqualTo(MatchStatus.DISPUTED);
    assertThat(match.canAnswerDispute(userId, dispute)).isFalse();
  }

  @ParameterizedTest
  @ValueSource(longs = {1L, 5L})
  void accept_inDoubles_isForEitherPlayerOfTheSideAcrossFromTheDisputer(long answerer) {
    var match = Match.record(doubles(ENTERER), NOW);
    Dispute dispute = match.dispute(3L, WRONG_SCORE, NOW);

    assertThat(match.canAnswerDispute(4L, dispute)).isFalse();
    assertThatThrownBy(() -> match.acceptDispute(dispute, 4L, NOW))
        .isInstanceOf(CannotAnswerDisputeException.class);
    assertThat(match.canAnswerDispute(answerer, dispute)).isTrue();
    match.acceptDispute(dispute, answerer, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(match.canAnswerDispute(answerer, dispute)).isFalse();
  }

  @Test
  void accept_aPastResult_isForTheSideAcrossFromTheDisputer() {
    long disputer = OPPONENT;
    long answerer = ENTERER;
    var match = Match.record(adminEntered(), NOW);
    Dispute dispute = match.dispute(disputer, WRONG_SCORE, NOW);

    assertThatThrownBy(() -> match.acceptDispute(dispute, disputer, NOW))
        .isInstanceOf(CannotAnswerDisputeException.class);
    assertThatThrownBy(() -> match.acceptDispute(dispute, ADMIN, NOW))
        .isInstanceOf(CannotAnswerDisputeException.class);
    match.acceptDispute(dispute, answerer, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(match.score()).isEqualTo(SIDE2_WINS);
  }

  @Test
  void confirm_adminEnteredMatch_onlyTheLosingSideCan() {
    var match = Match.record(adminEntered(), NOW);

    assertThatThrownBy(() -> match.confirm(ENTERER, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
    assertThatThrownBy(() -> match.dispute(ENTERER, WRONG_SCORE, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
    match.confirm(OPPONENT, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
  }

  @Test
  void transition_storesTimeInMicroseconds() {
    Match match = awaiting();

    match.confirm(OPPONENT, Instant.parse("2026-12-20T11:00:00.123456789Z"));

    assertThat(match.getConfirmedAt()).isEqualTo(Instant.parse("2026-12-20T11:00:00.123456Z"));
  }

  private static Disputable disputableIn(MatchStatus status) {
    Match match = awaiting();
    if (status == MatchStatus.AWAITING_CONFIRMATION) {
      return new Disputable(match, null);
    }
    if (status == MatchStatus.CONFIRMED) {
      match.confirm(OPPONENT, NOW);
      return new Disputable(match, null);
    }
    Dispute dispute = match.dispute(OPPONENT, WRONG_SCORE, NOW);
    if (status == MatchStatus.RESOLVED) {
      match.acceptDispute(dispute, ENTERER, NOW);
    }
    if (status == MatchStatus.VOIDED) {
      match.rejectDispute(dispute, ENTERER, NOW);
    }
    return new Disputable(match, dispute);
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
        ADMIN,
        List.of(ENTERER),
        List.of(OPPONENT),
        SIDE1_WINS);
  }
}
