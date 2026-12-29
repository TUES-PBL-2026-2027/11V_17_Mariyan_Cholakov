package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class BracketViewerTest {

  private static final Instant START = Instant.parse("2027-05-15T07:00:00Z");
  private static final Instant END = START.plusSeconds(5400);

  private final TournamentMatch match =
      TournamentMatch.drawn(
          1L,
          new Pairing(new BracketPosition(1, 1), 1L, 2L, null),
          new Placement(new Slot("Court 1", START, END), null));

  @Test
  void isLive_fromItsStartUntilItsEndWhileThereIsNoScore() {
    assertThat(at(START.minusSeconds(1), 1L).isLive(match)).isFalse();
    assertThat(at(START, 1L).isLive(match)).isTrue();
    assertThat(at(END, 1L).isLive(match)).isFalse();
    match.enterScore(5L);
    assertThat(at(START, 1L).isLive(match)).isFalse();
  }

  @Test
  void isLive_needsBothPlayers() {
    TournamentMatch waiting =
        TournamentMatch.drawn(
            1L,
            new Pairing(new BracketPosition(2, 1), 1L, null, null),
            new Placement(new Slot("Court 1", START, END), null));

    assertThat(at(START, 1L).isLive(waiting)).isFalse();
  }

  @Test
  void canEnterResult_isForItsPlayersWhileThereIsNoScore() {
    assertThat(at(START, 1L).canEnterResult(match)).isTrue();
    assertThat(at(START, 3L).canEnterResult(match)).isFalse();
    match.enterScore(5L);
    assertThat(at(START, 1L).canEnterResult(match)).isFalse();
  }

  private static BracketViewer at(Instant now, Long userId) {
    return new BracketViewer(userId, false, true, now);
  }
}
