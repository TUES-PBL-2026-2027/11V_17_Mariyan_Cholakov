package bg.deuce.tournament.service;

import bg.deuce.group.domain.GroupDeletedEvent;
import bg.deuce.tournament.repository.TournamentRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Deletes a deleted group's tournaments that have not been drawn, in the deleting transaction.
 * Running ones stay for their entrants.
 */
@Component
public class GroupTournamentsRemover {

  private final TournamentRepository tournaments;

  public GroupTournamentsRemover(TournamentRepository tournaments) {
    this.tournaments = tournaments;
  }

  @EventListener
  public void onGroupDeleted(GroupDeletedEvent event) {
    tournaments.deleteOpenOfGroup(event.groupId());
  }
}
