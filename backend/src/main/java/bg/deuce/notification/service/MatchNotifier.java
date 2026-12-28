package bg.deuce.notification.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreDisputedEvent;
import bg.deuce.common.ScoreEnteredEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.repository.NotificationRepository;
import java.util.List;
import java.util.function.Function;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Tells players what happened to a match: a score or a proposed one waits for them, a proposal was
 * accepted, or the match was voided. The recipients come with the event. The listeners run after
 * the commit and each in a transaction of its own: a failure here must never undo the match change.
 */
@Component
public class MatchNotifier {

  private final NotificationRepository notifications;

  public MatchNotifier(NotificationRepository notifications) {
    this.notifications = notifications;
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onScoreEntered(ScoreEnteredEvent event) {
    tell(
        event.awaitingUserIds(),
        userId -> Notification.scoreToConfirm(userId, event.matchId(), event.enteredById()));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onScoreDisputed(ScoreDisputedEvent event) {
    tell(event.awaitingUserIds(), userId -> Notification.scoreDisputed(userId, event));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onDisputeSettled(DisputeSettledEvent event) {
    tell(event.playerIds(), userId -> Notification.disputeSettled(userId, event));
  }

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onMatchVoided(MatchVoidedEvent event) {
    tell(event.playerIds(), userId -> Notification.matchVoided(userId, event.matchId()));
  }

  private void tell(List<Long> recipients, Function<Long, Notification> message) {
    notifications.saveAll(recipients.stream().map(message).toList());
  }
}
