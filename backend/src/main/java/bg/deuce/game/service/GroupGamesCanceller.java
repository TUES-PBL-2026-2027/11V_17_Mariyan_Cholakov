package bg.deuce.game.service;

import bg.deuce.common.GroupGameCancelledEvent;
import bg.deuce.game.domain.GamePlayerRow;
import bg.deuce.game.domain.GamePost;
import bg.deuce.game.repository.GameParticipantRepository;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.group.domain.GroupDeletedEvent;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Cancels a deleted group's upcoming games. It runs in the deleting transaction, so a group is
 * never gone with its games still on.
 */
@Component
public class GroupGamesCanceller {

  private final GamePostRepository games;
  private final GameParticipantRepository participants;
  private final Clock clock;
  private final ApplicationEventPublisher events;

  public GroupGamesCanceller(
      GamePostRepository games,
      GameParticipantRepository participants,
      Clock clock,
      ApplicationEventPublisher events) {
    this.games = games;
    this.participants = participants;
    this.clock = clock;
    this.events = events;
  }

  @EventListener
  public void onGroupDeleted(GroupDeletedEvent event) {
    List<GamePost> upcoming = games.findUpcomingOfGroup(event.groupId(), clock.instant());
    upcoming.forEach(GamePost::cancelForDeletedGroup);
    announce(upcoming.stream().map(GamePost::getId).toList());
  }

  private void announce(List<Long> gameIds) {
    if (gameIds.isEmpty()) {
      return;
    }
    Map<Long, List<Long>> players =
        participants.findPlayersOfGames(gameIds).stream()
            .collect(
                Collectors.groupingBy(
                    GamePlayerRow::gameId,
                    Collectors.mapping(GamePlayerRow::userId, Collectors.toList())));
    players.forEach((gameId, ids) -> events.publishEvent(new GroupGameCancelledEvent(gameId, ids)));
  }
}
