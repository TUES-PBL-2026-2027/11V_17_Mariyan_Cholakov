package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;

class SetScoreTest {

  @Test
  void toMatchSet_gamesOnly_isAPlainSet() {
    MatchSet set = new SetScore(6, 4, null, null, false).toMatchSet();

    assertThat(set).isEqualTo(MatchSet.of(6, 4));
  }

  @Test
  void toMatchSet_gamesWithTiebreak_isATiebreakSet() {
    MatchSet set = new SetScore(6, 7, 5, 7, false).toMatchSet();

    assertThat(set).isEqualTo(MatchSet.withTiebreak(6, 7, new Tiebreak(5, 7)));
  }

  @Test
  void toMatchSet_matchTiebreak_hasNoGames() {
    MatchSet set = new SetScore(null, null, 10, 8, true).toMatchSet();

    assertThat(set).isEqualTo(MatchSet.matchTiebreak(10, 8));
  }

  @Test
  void toMatchSet_impossibleSet_throws() {
    assertThatThrownBy(() -> new SetScore(6, 5, null, null, false).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_sevenSixWithoutTiebreak_throws() {
    assertThatThrownBy(() -> new SetScore(7, 6, null, null, false).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_onlyOneSideOfTheGames_throws() {
    assertThatThrownBy(() -> new SetScore(6, null, null, null, false).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_noNumbers_throws() {
    assertThatThrownBy(() -> new SetScore(null, null, null, null, false).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_onlyOneSideOfTheTiebreak_throws() {
    assertThatThrownBy(() -> new SetScore(7, 6, 7, null, false).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_matchTiebreakWithGames_throws() {
    assertThatThrownBy(() -> new SetScore(6, 4, 10, 8, true).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void toMatchSet_matchTiebreakWithoutPoints_throws() {
    assertThatThrownBy(() -> new SetScore(null, null, null, null, true).toMatchSet())
        .isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void of_roundTripsEveryKindOfSet() {
    for (MatchSet set :
        List.of(
            MatchSet.of(6, 2),
            MatchSet.withTiebreak(7, 6, new Tiebreak(9, 7)),
            MatchSet.matchTiebreak(7, 10))) {
      assertThat(SetScore.of(set).toMatchSet()).isEqualTo(set);
    }
  }

  @Test
  void toScore_validSets_buildsTheScore() {
    Score score =
        SetScore.toScore(
            List.of(
                new SetScore(6, 4, null, null, false),
                new SetScore(3, 6, null, null, false),
                new SetScore(null, null, 10, 8, true)));

    assertThat(score.winnerSide()).isEqualTo(1);
    assertThat(score.sets()).hasSize(3);
  }

  @Test
  void toScore_setAfterTheMatchIsDecided_throws() {
    List<SetScore> sets =
        List.of(
            new SetScore(6, 0, null, null, false),
            new SetScore(6, 0, null, null, false),
            new SetScore(6, 0, null, null, false));

    assertThatThrownBy(() -> SetScore.toScore(sets)).isInstanceOf(InvalidScoreException.class);
  }

  @Test
  void swapped_plainSet_turnsTheGamesRound() {
    assertThat(new SetScore(6, 4, null, null, false).swapped())
        .isEqualTo(new SetScore(4, 6, null, null, false));
  }

  @Test
  void swapped_tiebreakSet_turnsGamesAndTiebreakPointsRound() {
    assertThat(new SetScore(7, 6, 7, 5, false).swapped())
        .isEqualTo(new SetScore(6, 7, 5, 7, false));
  }

  @Test
  void swapped_matchTiebreak_turnsThePointsRoundAndStaysATiebreak() {
    assertThat(new SetScore(null, null, 10, 8, true).swapped())
        .isEqualTo(new SetScore(null, null, 8, 10, true));
  }

  @Test
  void swapped_twice_isTheOriginalSet() {
    var set = new SetScore(7, 6, 7, 5, false);

    assertThat(set.swapped().swapped()).isEqualTo(set);
  }

  @Test
  void swapped_ofAValidSet_isStillAValidSet() {
    MatchSet set = new SetScore(7, 6, 7, 5, false).swapped().toMatchSet();

    assertThat(set).isEqualTo(MatchSet.withTiebreak(6, 7, new Tiebreak(5, 7)));
  }
}
