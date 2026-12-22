package bg.deuce.reliability.service;

import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import bg.deuce.common.GameCancelledEvent;
import bg.deuce.common.GameLeftEvent;
import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.reliability.domain.ReliabilityChange;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

class ReliabilityUpdaterTest {

  private static final Instant START = Instant.parse("2027-01-10T18:00:00Z");

  private final ReliabilityLedger ledger = mock(ReliabilityLedger.class);
  private final ReliabilityUpdater updater = new ReliabilityUpdater(ledger);

  @Test
  void onGameLeft_lessThan24HoursBefore_recordsALateCancel() {
    updater.onGameLeft(new GameLeftEvent(1L, 2L, 3L, START, START.minus(Duration.ofHours(23))));

    verify(ledger).record(ReliabilityChange.lateCancel(1L, 2L));
  }

  @Test
  void onGameLeft_25HoursBefore_recordsNothing() {
    updater.onGameLeft(new GameLeftEvent(1L, 2L, 3L, START, START.minus(Duration.ofHours(25))));

    verifyNoInteractions(ledger);
  }

  @Test
  void onGameCancelled_lateWithOthersIn_penalisesTheAuthor() {
    updater.onGameCancelled(cancelled(Duration.ofHours(2), List.of(3L)));

    verify(ledger).record(ReliabilityChange.lateCancel(1L, 2L));
  }

  @Test
  void onGameCancelled_lateButEmpty_recordsNothing() {
    updater.onGameCancelled(cancelled(Duration.ofHours(2), List.of()));

    verifyNoInteractions(ledger);
  }

  @Test
  void onMatchConfirmed_gameMatch_recordsPlayedForEveryPlayerInIdOrder() {
    updater.onMatchConfirmed(confirmed(7L));

    // In id order whatever the sides, so parallel matches lock the same players the same way.
    InOrder inOrder = inOrder(ledger);
    inOrder.verify(ledger).record(ReliabilityChange.played(10L, 7L));
    inOrder.verify(ledger).record(ReliabilityChange.played(20L, 7L));
  }

  @Test
  void onMatchConfirmed_pastResult_recordsNothing() {
    updater.onMatchConfirmed(confirmed(null));

    verifyNoInteractions(ledger);
  }

  private static GameCancelledEvent cancelled(Duration beforeStart, List<Long> others) {
    return new GameCancelledEvent(1L, 2L, START, START.minus(beforeStart), others);
  }

  private static MatchConfirmedEvent confirmed(Long gamePostId) {
    return new MatchConfirmedEvent(
        1L, MatchConfirmedEvent.SINGLES, List.of(20L), List.of(10L), 1, 12, 5, START, gamePostId);
  }
}
