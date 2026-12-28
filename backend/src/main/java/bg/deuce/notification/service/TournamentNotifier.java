package bg.deuce.notification.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.TournamentDrawnEvent;
import bg.deuce.common.TournamentMatchReadyEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.repository.NotificationRepository;
import java.util.List;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Tells entrants that the draw is made and two players that their next match is set. The listeners
 * run after the commit, each in a transaction of its own, like the other notifiers.
 */
@Component
public class TournamentNotifier {

  private final NotificationRepository notifications;

  public TournamentNotifier(NotificationRepository notifications) {
    this.notifications = notifications;
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onTournamentDrawn(TournamentDrawnEvent event) {
    notifications.saveAll(
        event.entrantIds().stream()
            .map(userId -> Notification.tournamentDrawn(userId, event.tournamentId()))
            .toList());
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onTournamentMatchReady(TournamentMatchReadyEvent event) {
    Long tournamentId = event.tournamentId();
    notifications.saveAll(
        List.of(
            Notification.tournamentMatch(event.player1Id(), tournamentId, event.player2Id()),
            Notification.tournamentMatch(event.player2Id(), tournamentId, event.player1Id())));
  }
}
