package bg.deuce.tournament.service;

import bg.deuce.group.domain.NotGroupAdminException;
import bg.deuce.group.service.GroupService;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentNotFoundException;
import bg.deuce.tournament.repository.TournamentEntryRepository;
import bg.deuce.tournament.repository.TournamentRepository;
import org.springframework.stereotype.Component;

/** Finds a tournament for someone who may see it. For anyone else it does not exist. */
@Component
public class TournamentAccess {

  private final TournamentRepository tournaments;
  private final TournamentEntryRepository entries;
  private final GroupService groupService;

  public TournamentAccess(
      TournamentRepository tournaments,
      TournamentEntryRepository entries,
      GroupService groupService) {
    this.tournaments = tournaments;
    this.entries = entries;
    this.groupService = groupService;
  }

  /** Members of its group and its entrants may see it. */
  Tournament find(Long userId, Long tournamentId) {
    Tournament tournament =
        tournaments.findById(tournamentId).orElseThrow(TournamentNotFoundException::new);
    return requireVisible(tournament, userId);
  }

  /** As {@link #find}, with the row locked until the transaction ends. */
  Tournament findForUpdate(Long userId, Long tournamentId) {
    Tournament tournament =
        tournaments.findByIdForUpdate(tournamentId).orElseThrow(TournamentNotFoundException::new);
    return requireVisible(tournament, userId);
  }

  /** As {@link #findForUpdate}, for an admin of its group only. */
  Tournament findForManaging(Long userId, Long tournamentId) {
    Tournament tournament = findForUpdate(userId, tournamentId);
    requireAdmin(userId, tournament);
    return tournament;
  }

  void requireAdmin(Long userId, Tournament tournament) {
    if (!canManage(userId, tournament)) {
      throw new NotGroupAdminException();
    }
  }

  // A deleted group has no members left, so nobody manages what remains of it.
  boolean canManage(Long userId, Tournament tournament) {
    return groupService.isAdmin(userId, tournament.getGroupId());
  }

  private Tournament requireVisible(Tournament tournament, Long userId) {
    boolean member = groupService.isMember(userId, tournament.getGroupId());
    if (!member && !entries.existsByTournamentIdAndUserId(tournament.getId(), userId)) {
      throw new TournamentNotFoundException();
    }
    return tournament;
  }
}
