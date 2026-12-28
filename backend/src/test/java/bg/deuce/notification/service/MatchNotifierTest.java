package bg.deuce.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreDisputedEvent;
import bg.deuce.common.ScoreEnteredEvent;
import bg.deuce.notification.domain.Notification;
import bg.deuce.notification.domain.NotificationKind;
import bg.deuce.notification.repository.NotificationRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class MatchNotifierTest {

  private final NotificationRepository notifications = mock(NotificationRepository.class);
  private final MatchNotifier notifier = new MatchNotifier(notifications);

  @Test
  void onScoreEntered_savesOneNotificationPerAwaitingPlayer() {
    notifier.onScoreEntered(new ScoreEnteredEvent(5L, 7L, List.of(3L, 4L)));

    List<Notification> saved = saved();
    assertThat(saved).extracting(Notification::getUserId).containsExactly(3L, 4L);
    assertThat(saved)
        .extracting(Notification::getKind)
        .containsOnly(NotificationKind.SCORE_TO_CONFIRM);
    assertThat(saved).allSatisfy(n -> assertThat(n.getPayload()).containsEntry("matchId", 5L));
    assertThat(saved).allSatisfy(n -> assertThat(n.actorId()).contains(7L));
  }

  @Test
  void onScoreDisputed_asksEachPlayerWhoMayAnswer() {
    notifier.onScoreDisputed(new ScoreDisputedEvent(5L, 7L, List.of(3L, 4L)));

    List<Notification> saved = saved();
    assertThat(saved).extracting(Notification::getUserId).containsExactly(3L, 4L);
    assertThat(saved)
        .extracting(Notification::getKind)
        .containsOnly(NotificationKind.SCORE_DISPUTED);
    assertThat(saved).allSatisfy(n -> assertThat(n.actorId()).contains(7L));
  }

  @Test
  void onDisputeSettled_savesOneNotificationPerPlayerNamingWhoAccepted() {
    notifier.onDisputeSettled(new DisputeSettledEvent(5L, 8L, List.of(1L, 2L)));

    List<Notification> saved = saved();
    assertThat(saved).extracting(Notification::getUserId).containsExactly(1L, 2L);
    assertThat(saved)
        .extracting(Notification::getKind)
        .containsOnly(NotificationKind.DISPUTE_SETTLED);
    assertThat(saved).allSatisfy(n -> assertThat(n.actorId()).contains(8L));
  }

  @Test
  void onMatchVoided_savesOneNotificationPerPlayer() {
    notifier.onMatchVoided(new MatchVoidedEvent(5L, List.of(1L, 2L)));

    assertThat(saved())
        .extracting(Notification::getKind)
        .containsOnly(NotificationKind.MATCH_VOIDED);
    assertThat(saved()).extracting(Notification::getUserId).containsExactly(1L, 2L);
  }

  @SuppressWarnings("unchecked")
  private List<Notification> saved() {
    ArgumentCaptor<List<Notification>> captor = ArgumentCaptor.forClass(List.class);
    verify(notifications).saveAll(captor.capture());
    return captor.getValue();
  }
}
