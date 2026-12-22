package bg.deuce.reliability.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.GameCancelledEvent;
import bg.deuce.common.GameLeftEvent;
import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.reliability.domain.Departure;
import bg.deuce.reliability.domain.ReliabilityChange;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Moves reliability scores when a player pulls out of a game late and when a game gets played. The
 * listeners run after the commit and each in a transaction of its own: a problem here must never
 * undo a player leaving a game or a match being confirmed, and the ledger counts an event seen
 * twice once.
 */
@Component
public class ReliabilityUpdater {

  private final ReliabilityLedger ledger;

  public ReliabilityUpdater(ReliabilityLedger ledger) {
    this.ledger = ledger;
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGameLeft(GameLeftEvent event) {
    // The author is always still in the game, so the leaver always leaves someone waiting.
    boolean authorStillWaiting = true;
    penaliseIfLate(
        new Departure(
            event.userId(), event.gameId(), event.startsAt(), event.leftAt(), authorStillWaiting));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGameCancelled(GameCancelledEvent event) {
    penaliseIfLate(
        new Departure(
            event.authorId(),
            event.gameId(),
            event.startsAt(),
            event.cancelledAt(),
            event.otherPlayersIn()));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onMatchConfirmed(MatchConfirmedEvent event) {
    if (!event.isFromGame()) {
      return;
    }
    // In id order, because each change locks the player's profile: two matches with the same
    // players confirmed at once then queue up instead of deadlocking.
    event.players().stream()
        .sorted()
        .forEach(id -> ledger.record(ReliabilityChange.played(id, event.gamePostId())));
  }

  private void penaliseIfLate(Departure departure) {
    if (departure.isLateCancel()) {
      ledger.record(ReliabilityChange.lateCancel(departure.userId(), departure.gamePostId()));
    }
  }
}
