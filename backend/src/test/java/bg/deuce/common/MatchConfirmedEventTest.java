package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class MatchConfirmedEventTest {

  private static final Instant CONFIRMED_AT = Instant.parse("2026-12-20T10:00:00Z");

  @Test
  void winnersAndLosers_whenSideTwoWon_areSideTwoThenSideOne() {
    MatchConfirmedEvent event = singles(2);

    assertThat(event.winners()).containsExactly(20L);
    assertThat(event.losers()).containsExactly(10L);
    assertThat(event.winnerGames()).isEqualTo(12);
    assertThat(event.loserGames()).isEqualTo(5);
  }

  @Test
  void winnersAndLosers_whenSideOneWon_areSideOneThenSideTwo() {
    MatchConfirmedEvent event = singles(1);

    assertThat(event.winners()).containsExactly(10L);
    assertThat(event.losers()).containsExactly(20L);
    assertThat(event.winnerGames()).isEqualTo(5);
    assertThat(event.loserGames()).isEqualTo(12);
  }

  @Test
  void isSingles_onlyForTheSinglesFormat() {
    MatchConfirmedEvent doubles =
        new MatchConfirmedEvent(
            1L, "DOUBLES", List.of(10L, 11L), List.of(20L, 21L), 1, 12, 5, CONFIRMED_AT, null);

    assertThat(singles(1).isSingles()).isTrue();
    assertThat(doubles.isSingles()).isFalse();
  }

  @Test
  void isFromGame_onlyWhenAGamePostIsNamed() {
    MatchConfirmedEvent fromGame =
        new MatchConfirmedEvent(
            1L,
            MatchConfirmedEvent.SINGLES,
            List.of(10L),
            List.of(20L),
            1,
            12,
            5,
            CONFIRMED_AT,
            7L);

    assertThat(fromGame.isFromGame()).isTrue();
    assertThat(singles(1).isFromGame()).isFalse();
  }

  @Test
  void players_areBothSidesInOrder() {
    MatchConfirmedEvent doubles =
        new MatchConfirmedEvent(
            1L, "DOUBLES", List.of(10L, 11L), List.of(20L, 21L), 1, 12, 5, CONFIRMED_AT, null);

    assertThat(doubles.players()).containsExactly(10L, 11L, 20L, 21L);
  }

  private static MatchConfirmedEvent singles(int winnerSide) {
    return new MatchConfirmedEvent(
        1L,
        MatchConfirmedEvent.SINGLES,
        List.of(10L),
        List.of(20L),
        winnerSide,
        5,
        12,
        CONFIRMED_AT,
        null);
  }
}
