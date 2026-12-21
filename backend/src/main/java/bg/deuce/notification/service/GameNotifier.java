package bg.deuce.notification.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.GameJoinedEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.repository.NotificationRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Tells a game's author that someone joined. It runs after the commit and in a transaction of its
 * own: a failure here must never undo the join.
 */
@Component
public class GameNotifier {

  private final NotificationRepository notifications;

  public GameNotifier(NotificationRepository notifications) {
    this.notifications = notifications;
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGameJoined(GameJoinedEvent event) {
    notifications.save(
        Notification.playerJoined(event.authorId(), event.gameId(), event.joinerId()));
  }
}
