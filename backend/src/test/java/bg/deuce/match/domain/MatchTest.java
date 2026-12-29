package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class MatchTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Instant PLAYED = NOW.minus(Duration.ofHours(2));
  private static final Score SIDE1_WINS = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));
  private static final Score SIDE2_WINS = Score.of(List.of(MatchSet.of(2, 6), MatchSet.of(4, 6)));

  @Test
  void record_validSingles_waitsForConfirmation() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.AWAITING_CONFIRMATION);
    assertThat(match.getPlayers()).containsExactly(new MatchPlayer(1L, 1), new MatchPlayer(2L, 2));
    assertThat(match.getEnteredBy()).isEqualTo(1L);
    assertThat(match.getPlayedAt()).isEqualTo(PLAYED);
  }

  @Test
  void record_validDoubles_keepsBothPlayersOfEachSide() {
    var match = Match.record(doubles(List.of(1L, 2L), List.of(3L, 4L)), NOW);

    assertThat(match.getPlayers()).hasSize(4);
    assertThat(match.sideOf(2L)).hasValue(1);
    assertThat(match.sideOf(3L)).hasValue(2);
  }

  @Test
  void record_singlesWithTwoOnASide_throws() {
    NewMatch match = withPlayers(MatchFormat.SINGLES, List.of(1L, 2L), List.of(3L));

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_doublesWithOneOnASide_throws() {
    NewMatch match = withPlayers(MatchFormat.DOUBLES, List.of(1L, 2L), List.of(3L));

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_noPlayers_throws() {
    NewMatch match = withPlayers(MatchFormat.SINGLES, List.of(), List.of());

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_sameUserOnBothSides_throws() {
    assertThatThrownBy(() -> Match.record(singles(1L, 1L, 1L), NOW))
        .isInstanceOf(InvalidMatchException.class)
        .hasMessageContaining("twice");
  }

  @Test
  void record_sameUserTwiceInDoubles_throws() {
    NewMatch match = doubles(List.of(1L, 2L), List.of(3L, 1L));

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_gameWithoutGamePost_throws() {
    NewMatch match = from(MatchSource.GAME, null, 1L);

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_pastResultWithGamePost_throws() {
    NewMatch match = from(MatchSource.PAST_RESULT, 7L, 1L);

    assertThatThrownBy(() -> Match.record(match, NOW)).isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void record_gameWithGamePost_keepsTheGamePost() {
    var match = Match.record(from(MatchSource.GAME, 7L, 1L), NOW);

    assertThat(match.getGamePostId()).isEqualTo(7L);
  }

  @Test
  void record_playedInTheFuture_throws() {
    NewMatch match = playedAt(NOW.plusSeconds(1));

    assertThatThrownBy(() -> Match.record(match, NOW))
        .isInstanceOf(InvalidMatchException.class)
        .hasMessageContaining("future");
  }

  @Test
  void record_playedRightNow_isAccepted() {
    assertThat(Match.record(playedAt(NOW), NOW).getPlayedAt()).isEqualTo(NOW);
  }

  @Test
  void record_winnerIsDerivedFromTheScore() {
    assertThat(Match.record(singles(1L, 2L, 1L, SIDE1_WINS), NOW).getWinnerSide()).isEqualTo(1);
    assertThat(Match.record(singles(1L, 2L, 1L, SIDE2_WINS), NOW).getWinnerSide()).isEqualTo(2);
  }

  @Test
  void record_deadlineIsFortyEightHoursAfterNow() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    assertThat(match.getConfirmDeadline()).isEqualTo(NOW.plus(Duration.ofHours(48)));
  }

  @Test
  void record_cutsTimesToMicroseconds() {
    var now = Instant.parse("2026-12-20T10:00:00.123456789Z");
    var match = Match.record(playedAt(now), now);

    assertThat(match.getPlayedAt()).isEqualTo(Instant.parse("2026-12-20T10:00:00.123456Z"));
    assertThat(match.getConfirmDeadline()).isEqualTo(Instant.parse("2026-12-22T10:00:00.123456Z"));
  }

  @Test
  void score_returnsTheEnteredSets() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    assertThat(match.score()).isEqualTo(SIDE1_WINS);
  }

  @Test
  void canAnswer_theOpponent_isTrue() {
    assertThat(Match.record(singles(1L, 2L, 1L), NOW).canAnswer(2L)).isTrue();
  }

  @Test
  void canAnswer_theOpponentOnceConfirmed_isFalse() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    match.confirm(2L, NOW);

    assertThat(match.canAnswer(2L)).isFalse();
  }

  @Test
  void side1AndSide2_listThePlayersOfEachSideInIdOrder() {
    var match = Match.record(doubles(List.of(4L, 1L), List.of(3L, 2L)), NOW);

    assertThat(match.side1()).containsExactly(1L, 4L);
    assertThat(match.side2()).containsExactly(2L, 3L);
  }

  @Test
  void canAnswer_theEnterer_isFalse() {
    assertThat(Match.record(singles(1L, 2L, 1L), NOW).canAnswer(1L)).isFalse();
  }

  @Test
  void canAnswer_theEnterersDoublesPartner_isFalse() {
    var match = Match.record(doubles(List.of(1L, 2L), List.of(3L, 4L)), NOW);

    assertThat(match.canAnswer(2L)).isFalse();
    assertThat(match.canAnswer(3L)).isTrue();
    assertThat(match.canAnswer(4L)).isTrue();
  }

  @Test
  void canAnswer_aNonPlayer_isFalse() {
    assertThat(Match.record(singles(1L, 2L, 1L), NOW).canAnswer(99L)).isFalse();
  }

  @Test
  void canAnswer_adminWhoIsNotAPlayerEntered_onlyTheLosingSideIsTrue() {
    var match = Match.record(doubles(List.of(1L, 2L), List.of(3L, 4L), 99L), NOW);

    assertThat(List.of(3L, 4L)).allMatch(match::canAnswer);
    assertThat(List.of(1L, 2L)).noneMatch(match::canAnswer);
    assertThat(match.canAnswer(99L)).isFalse();
  }

  @Test
  void playerIds_listsEveryPlayerInIdOrder() {
    var match = Match.record(doubles(List.of(4L, 1L), List.of(3L, 2L)), NOW);

    assertThat(match.playerIds()).containsExactly(1L, 2L, 3L, 4L);
  }

  @Test
  void answeringPlayerIds_singles_isTheOpponentOnly() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    assertThat(match.answeringPlayerIds()).containsExactly(2L);
  }

  @Test
  void answeringPlayerIds_doubles_isTheOtherSideNotTheEnterersPartner() {
    var match = Match.record(doubles(List.of(1L, 2L), List.of(3L, 4L)), NOW);

    assertThat(match.answeringPlayerIds()).containsExactly(3L, 4L);
  }

  @Test
  void answeringPlayerIds_enteredByANonPlayer_isTheLosingSide() {
    var match = Match.record(singles(1L, 2L, 99L), NOW);

    assertThat(match.answeringPlayerIds()).containsExactly(2L);
  }

  @Test
  void isPlayer_andSideOf_knowWhoPlayed() {
    var match = Match.record(singles(1L, 2L, 1L), NOW);

    assertThat(match.isPlayer(2L)).isTrue();
    assertThat(match.isPlayer(3L)).isFalse();
    assertThat(match.sideOf(3L)).isEmpty();
  }

  private static NewMatch singles(Long first, Long second, Long enteredBy) {
    return singles(first, second, enteredBy, SIDE1_WINS);
  }

  private static NewMatch singles(Long first, Long second, Long enteredBy, Score score) {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.SINGLES,
        PLAYED,
        enteredBy,
        List.of(first),
        List.of(second),
        score);
  }

  private static NewMatch doubles(List<Long> side1, List<Long> side2) {
    return doubles(side1, side2, 1L);
  }

  private static NewMatch doubles(List<Long> side1, List<Long> side2, Long enteredBy) {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.DOUBLES,
        PLAYED,
        enteredBy,
        side1,
        side2,
        SIDE1_WINS);
  }

  private static NewMatch withPlayers(MatchFormat format, List<Long> side1, List<Long> side2) {
    return new NewMatch(
        MatchSource.PAST_RESULT, null, null, format, PLAYED, 1L, side1, side2, SIDE1_WINS);
  }

  private static NewMatch from(MatchSource source, Long gamePostId, Long enteredBy) {
    return new NewMatch(
        source,
        gamePostId,
        null,
        MatchFormat.SINGLES,
        PLAYED,
        enteredBy,
        List.of(1L),
        List.of(2L),
        SIDE1_WINS);
  }

  private static NewMatch playedAt(Instant playedAt) {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.SINGLES,
        playedAt,
        1L,
        List.of(1L),
        List.of(2L),
        SIDE1_WINS);
  }
}
