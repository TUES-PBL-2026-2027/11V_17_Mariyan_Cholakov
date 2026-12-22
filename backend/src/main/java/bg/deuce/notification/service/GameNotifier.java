package bg.deuce.notification.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.GameCancelledEvent;
import bg.deuce.common.GameJoinedEvent;
import bg.deuce.common.GameLeftEvent;
import bg.deuce.common.GroupGameCancelledEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.repository.NotificationRepository;
import java.util.List;
import java.util.function.Function;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Tells players what happened to a game: someone joined or left it, or it was cancelled. The
 * listeners run after the commit and each in a transaction of its own: a failure here must never
 * undo the change to the game.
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

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGameLeft(GameLeftEvent event) {
    notifications.save(Notification.playerLeft(event.authorId(), event.gameId(), event.userId()));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGameCancelled(GameCancelledEvent event) {
    tell(
        event.otherPlayerIds(),
        userId -> Notification.gameCancelled(userId, event.gameId(), event.authorId()));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onGroupGameCancelled(GroupGameCancelledEvent event) {
    tell(event.playerIds(), userId -> Notification.groupGameCancelled(userId, event.gameId()));
  }

  private void tell(List<Long> recipients, Function<Long, Notification> message) {
    notifications.saveAll(recipients.stream().map(message).toList());
  }
}
