package bg.deuce.game.service;

import bg.deuce.game.domain.GamePost;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.group.domain.GroupDeletedEvent;
import java.time.Clock;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Cancels a deleted group's upcoming games. It runs in the deleting transaction, so a group is
 * never gone with its games still on.
 */
@Component
public class GroupGamesCanceller {

  private final GamePostRepository games;
  private final Clock clock;

  public GroupGamesCanceller(GamePostRepository games, Clock clock) {
    this.games = games;
    this.clock = clock;
  }

  @EventListener
  public void onGroupDeleted(GroupDeletedEvent event) {
    games
        .findUpcomingOfGroup(event.groupId(), clock.instant())
        .forEach(GamePost::cancelForDeletedGroup);
  }
}
