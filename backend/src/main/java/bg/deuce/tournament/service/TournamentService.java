package bg.deuce.tournament.service;

import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.service.GroupService;
import bg.deuce.tournament.domain.NewTournament;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentDates;
import bg.deuce.tournament.domain.TournamentDetails;
import bg.deuce.tournament.domain.TournamentEntry;
import bg.deuce.tournament.domain.TournamentLink;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.domain.TournamentNotFoundException;
import bg.deuce.tournament.domain.TournamentPlayer;
import bg.deuce.tournament.domain.TournamentStateException;
import bg.deuce.tournament.domain.TournamentSummary;
import bg.deuce.tournament.repository.TournamentEntryRepository;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import bg.deuce.tournament.repository.TournamentRepository;
import bg.deuce.user.service.ProfileService;
import bg.deuce.user.service.UserService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creating, reading and deleting tournaments, and players entering them. */
@Service
public class TournamentService {

  private final TournamentRepository tournaments;
  private final TournamentEntryRepository entries;
  private final TournamentMatchRepository tournamentMatches;
  private final TournamentAccess access;
  private final TournamentDetailsAssembler assembler;
  private final TournamentFormats formats;
  private final GroupService groupService;
  private final ProfileService profileService;
  private final UserService userService;
  private final Clock clock;

  public TournamentService(
      TournamentRepository tournaments,
      TournamentEntryRepository entries,
      TournamentMatchRepository tournamentMatches,
      TournamentAccess access,
      TournamentDetailsAssembler assembler,
      TournamentFormats formats,
      GroupService groupService,
      ProfileService profileService,
      UserService userService,
      Clock clock) {
    this.tournaments = tournaments;
    this.entries = entries;
    this.tournamentMatches = tournamentMatches;
    this.access = access;
    this.assembler = assembler;
    this.formats = formats;
    this.groupService = groupService;
    this.profileService = profileService;
    this.userService = userService;
    this.clock = clock;
  }

  /** Only an admin of the group. */
  @Transactional
  public TournamentDetails create(NewTournament details) {
    groupService.lockAsAdmin(details.createdBy(), details.groupId());
    LocalDate today = LocalDate.now(clock.withZone(TournamentDates.ZONE));
    Tournament created = tournaments.save(Tournament.open(details, today));
    return assembler.assemble(created, details.createdBy());
  }

  /** The group's tournaments, newest first; only for its members. */
  @Transactional(readOnly = true)
  public List<TournamentSummary> listOfGroup(Long userId, Long groupId) {
    if (!groupService.isMember(userId, groupId)) {
      throw new GroupNotFoundException();
    }
    List<Tournament> found = tournaments.findByGroupIdOrderByCreatedAtDescIdDesc(groupId);
    Listing listing = listingOf(found);
    return found.stream().map(tournament -> summaryOf(tournament, listing, userId)).toList();
  }

  @Transactional(readOnly = true)
  public TournamentDetails get(Long userId, Long tournamentId) {
    return assembler.assemble(access.find(userId, tournamentId), userId);
  }

  /**
   * The tournament a match's score was entered in, for those who may see that tournament. A voided
   * score no longer belongs to one.
   */
  @Transactional(readOnly = true)
  public TournamentLink ofMatch(Long userId, Long matchId) {
    Long tournamentId =
        tournamentMatches
            .findTournamentIdByMatchId(matchId)
            .orElseThrow(TournamentNotFoundException::new);
    Tournament tournament = access.find(userId, tournamentId);
    return new TournamentLink(tournament.getId(), tournament.getName());
  }

  /** Allowed only while no match has a score or a winner. */
  @Transactional
  public void delete(Long userId, Long tournamentId) {
    Tournament tournament = access.findForManaging(userId, tournamentId);
    boolean played =
        tournamentMatches.findByTournamentIdOrderByRoundAscPositionAsc(tournamentId).stream()
            .anyMatch(TournamentMatch::isPlayed);
    if (played) {
      throw new TournamentStateException("A tournament with a played match cannot be deleted");
    }
    tournaments.delete(tournament);
  }

  @Transactional
  public TournamentDetails enter(Long userId, Long tournamentId) {
    Tournament tournament = access.findForUpdate(userId, tournamentId);
    tournament.requireOpen();
    requireRoomFor(userId, tournament);
    profileService.get(userId);
    entries.save(TournamentEntry.of(tournamentId, userId));
    return assembler.assemble(tournament, userId);
  }

  @Transactional
  public TournamentDetails withdraw(Long userId, Long tournamentId) {
    Tournament tournament = access.findForUpdate(userId, tournamentId);
    tournament.requireOpen();
    TournamentEntry entry =
        entries
            .findByTournamentIdAndUserId(tournamentId, userId)
            .orElseThrow(() -> new TournamentStateException("You have not entered"));
    entries.delete(entry);
    return assembler.assemble(tournament, userId);
  }

  // Someone who sees the tournament without being a member left the group after entering, so the
  // first check covers them.
  private void requireRoomFor(Long userId, Tournament tournament) {
    if (entries.existsByTournamentIdAndUserId(tournament.getId(), userId)) {
      throw new TournamentStateException("You have entered already");
    }
    int maximum = formats.of(tournament.getFormat()).maxEntrants();
    if (entries.countByTournamentId(tournament.getId()) >= maximum) {
      throw new TournamentStateException("The tournament is full");
    }
  }

  // What the list needs besides the tournaments: entrants by tournament and winners' names.
  private record Listing(Map<Long, List<Long>> entrants, Map<Long, String> winners) {}

  private Listing listingOf(List<Tournament> found) {
    List<Long> ids = found.stream().map(Tournament::getId).toList();
    Map<Long, List<Long>> entrants =
        entries.findByTournamentIdIn(ids).stream()
            .collect(
                Collectors.groupingBy(
                    TournamentEntry::getTournamentId,
                    Collectors.mapping(TournamentEntry::getUserId, Collectors.toList())));
    List<Long> winnerIds =
        found.stream().map(Tournament::getWinnerId).filter(Objects::nonNull).toList();
    return new Listing(entrants, userService.displayNames(winnerIds));
  }

  private static TournamentSummary summaryOf(
      Tournament tournament, Listing listing, Long viewerId) {
    List<Long> entrants = listing.entrants().getOrDefault(tournament.getId(), List.of());
    Long winnerId = tournament.getWinnerId();
    TournamentPlayer winner =
        winnerId == null ? null : new TournamentPlayer(winnerId, listing.winners().get(winnerId));
    return new TournamentSummary(
        tournament.getId(),
        tournament.getName(),
        tournament.getFormat(),
        tournament.getStatus(),
        tournament.getStartsOn(),
        entrants.size(),
        entrants.contains(viewerId),
        winner);
  }
}
