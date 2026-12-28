package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class OrganiserConfirmationTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Long ENTERER = 1L;
  private static final Long ORGANISER = 9L;

  private static Match match(MatchSource source, Long gamePostId) {
    var score = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));
    return Match.record(
        new NewMatch(
            source,
            gamePostId,
            3L,
            MatchFormat.SINGLES,
            NOW,
            ENTERER,
            List.of(ENTERER),
            List.of(2L),
            score),
        NOW);
  }

  @Test
  void confirmByOrganiser_waitingTournamentScore_confirmsAndRecordsWho() {
    Match match = match(MatchSource.TOURNAMENT, null);

    match.confirmByOrganiser(ORGANISER, NOW);

    assertThat(match.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(match.getConfirmedBy()).isEqualTo(ORGANISER);
  }

  @Test
  void confirmByOrganiser_whoEnteredIt_throws() {
    Match match = match(MatchSource.TOURNAMENT, null);

    assertThatThrownBy(() -> match.confirmByOrganiser(ENTERER, NOW))
        .isInstanceOf(CannotAnswerScoreException.class);
  }

  @Test
  void confirmByOrganiser_disputedOrConfirmed_throws() {
    Match disputed = match(MatchSource.TOURNAMENT, null);
    var proposal = Score.of(List.of(MatchSet.of(2, 6), MatchSet.of(2, 6)));
    disputed.dispute(2L, new DisputeReport(DisputeReason.WRONG_SCORE, null, proposal), NOW);
    Match confirmed = match(MatchSource.TOURNAMENT, null);
    confirmed.confirm(2L, NOW);

    assertThatThrownBy(() -> disputed.confirmByOrganiser(ORGANISER, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class);
    assertThatThrownBy(() -> confirmed.confirmByOrganiser(ORGANISER, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class);
  }

  @Test
  void confirmByOrganiser_matchOfAGame_throws() {
    Match match = match(MatchSource.GAME, 4L);

    assertThatThrownBy(() -> match.confirmByOrganiser(ORGANISER, NOW))
        .isInstanceOf(IllegalMatchTransitionException.class);
  }
}
