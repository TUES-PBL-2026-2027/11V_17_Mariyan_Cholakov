package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GameStatus;
import bg.deuce.game.domain.PlayedGame;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class ResultRulesTest {

  private static final Instant START = Instant.parse("2026-12-01T10:00:00Z");
  private static final Instant AFTER_START = START.plusSeconds(3600);

  @Test
  void sidesOfGameResult_singles_putsTheCallerFirst() {
    MatchSides sides =
        ResultRules.sidesOfGameResult(singles(), new EnteringSide(2L, null), AFTER_START);

    assertThat(sides).isEqualTo(new MatchSides(List.of(2L), List.of(1L)));
  }

  @Test
  void sidesOfGameResult_doubles_putsCallerAndPartnerTogether() {
    MatchSides sides =
        ResultRules.sidesOfGameResult(doubles(), new EnteringSide(1L, 3L), AFTER_START);

    assertThat(sides).isEqualTo(new MatchSides(List.of(1L, 3L), List.of(2L, 4L)));
  }

  @Test
  void sidesOfGameResult_singlesWithPartner_throws() {
    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(singles(), new EnteringSide(1L, 2L), AFTER_START))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void sidesOfGameResult_doublesWithoutPartner_throws() {
    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(doubles(), new EnteringSide(1L, null), AFTER_START))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void sidesOfGameResult_doublesPartnerIsTheCaller_throws() {
    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(doubles(), new EnteringSide(1L, 1L), AFTER_START))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void sidesOfGameResult_doublesPartnerNotInTheGame_throws() {
    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(doubles(), new EnteringSide(1L, 99L), AFTER_START))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void sidesOfGameResult_beforeTheStart_throws() {
    assertThatThrownBy(() ->
            ResultRules.sidesOfGameResult(
                singles(), new EnteringSide(1L, null), START.minusSeconds(1)))
        .isInstanceOf(ResultNotAllowedException.class);
  }

  @Test
  void sidesOfGameResult_atTheStart_isAllowed() {
    assertThat(ResultRules.sidesOfGameResult(singles(), new EnteringSide(1L, null), START))
        .isNotNull();
  }

  @Test
  void sidesOfGameResult_lastMomentOfTheWindow_isAllowedAndOneSecondLaterIsNot() {
    Instant edge = START.plus(MatchRules.RESULT_ENTRY_WINDOW);

    assertThat(ResultRules.sidesOfGameResult(singles(), new EnteringSide(1L, null), edge))
        .isNotNull();
    assertThatThrownBy(() ->
            ResultRules.sidesOfGameResult(
                singles(), new EnteringSide(1L, null), edge.plusSeconds(1)))
        .isInstanceOf(ResultNotAllowedException.class);
  }

  @Test
  void sidesOfGameResult_cancelledGame_throws() {
    PlayedGame cancelled =
        new PlayedGame(5L, null, GameFormat.SINGLES, START, GameStatus.CANCELLED, List.of(1L, 2L));

    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(cancelled, new EnteringSide(1L, null), AFTER_START))
        .isInstanceOf(ResultNotAllowedException.class);
  }

  @Test
  void sidesOfGameResult_missingPlayers_throws() {
    PlayedGame half =
        new PlayedGame(5L, null, GameFormat.DOUBLES, START, GameStatus.OPEN, List.of(1L, 2L, 3L));

    assertThatThrownBy(
            () -> ResultRules.sidesOfGameResult(half, new EnteringSide(1L, 2L), AFTER_START))
        .isInstanceOf(ResultNotAllowedException.class)
        .hasMessage("The game does not have enough players");
  }

  @Test
  void allowsResult_aGameThatStartedWithEnoughPlayers_isTrue() {
    assertThat(ResultRules.allowsResult(singles(), AFTER_START)).isTrue();
  }

  @Test
  void allowsResult_beforeTheStart_isFalse() {
    assertThat(ResultRules.allowsResult(singles(), START.minusSeconds(1))).isFalse();
  }

  @Test
  void allowsResult_lastMomentOfTheWindow_isTrueAndOneSecondLaterIsFalse() {
    Instant edge = START.plus(MatchRules.RESULT_ENTRY_WINDOW);

    assertThat(ResultRules.allowsResult(singles(), edge)).isTrue();
    assertThat(ResultRules.allowsResult(singles(), edge.plusSeconds(1))).isFalse();
  }

  @Test
  void allowsResult_cancelledGame_isFalse() {
    PlayedGame cancelled =
        new PlayedGame(5L, null, GameFormat.SINGLES, START, GameStatus.CANCELLED, List.of(1L, 2L));

    assertThat(ResultRules.allowsResult(cancelled, AFTER_START)).isFalse();
  }

  @Test
  void allowsResult_missingPlayers_isFalse() {
    PlayedGame half =
        new PlayedGame(5L, null, GameFormat.DOUBLES, START, GameStatus.OPEN, List.of(1L, 2L, 3L));

    assertThat(ResultRules.allowsResult(half, AFTER_START)).isFalse();
  }

  @Test
  void allowsResult_alwaysAgreesWithTheCheckThatThrows() {
    List<PlayedGame> games =
        List.of(
            singles(),
            doubles(),
            new PlayedGame(
                5L, null, GameFormat.SINGLES, START, GameStatus.CANCELLED, List.of(1L, 2L)),
            new PlayedGame(5L, null, GameFormat.DOUBLES, START, GameStatus.OPEN, List.of(1L, 2L)));
    List<Instant> times =
        List.of(
            START.minusSeconds(1),
            START,
            AFTER_START,
            START.plus(MatchRules.RESULT_ENTRY_WINDOW),
            START.plus(MatchRules.RESULT_ENTRY_WINDOW).plusSeconds(1));

    for (PlayedGame game : games) {
      for (Instant now : times) {
        assertThat(ResultRules.allowsResult(game, now)).isEqualTo(refusalOf(game, now) == null);
      }
    }
  }

  @Test
  void requireNotTooOld_exactlyAYear_isAllowedAndOlderIsNot() {
    var now = Instant.parse("2026-12-21T12:00:00Z");

    ResultRules.requireNotTooOld(now.minus(MatchRules.PAST_RESULT_MAX_AGE), now);

    assertThatThrownBy(() ->
            ResultRules.requireNotTooOld(
                now.minus(MatchRules.PAST_RESULT_MAX_AGE).minus(Duration.ofSeconds(1)), now))
        .isInstanceOf(InvalidMatchException.class);
  }

  private static PlayedGame singles() {
    return new PlayedGame(5L, null, GameFormat.SINGLES, START, GameStatus.FULL, List.of(1L, 2L));
  }

  private static PlayedGame doubles() {
    return new PlayedGame(
        5L, null, GameFormat.DOUBLES, START, GameStatus.FULL, List.of(1L, 2L, 3L, 4L));
  }

  private static Throwable refusalOf(PlayedGame game, Instant now) {
    Long caller = game.activePlayerIds().getFirst();
    Long partner = game.format() == GameFormat.DOUBLES ? game.activePlayerIds().get(1) : null;
    return catchThrowable(
        () -> ResultRules.sidesOfGameResult(game, new EnteringSide(caller, partner), now));
  }
}
