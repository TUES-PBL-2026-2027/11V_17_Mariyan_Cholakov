package bg.deuce.tournament.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.rating.domain.PlayerRating;
import bg.deuce.rating.service.RatingService;
import bg.deuce.tournament.domain.Entrant;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentDetails;
import bg.deuce.tournament.domain.TournamentEntry;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.domain.TournamentPlayer;
import bg.deuce.tournament.repository.TournamentEntryRepository;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import bg.deuce.user.service.ProfileService;
import bg.deuce.user.service.UserService;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** Turns a tournament into what one viewer sees, with one query for all names and ratings. */
@Component
public class TournamentDetailsAssembler {

  private final TournamentEntryRepository entries;
  private final TournamentMatchRepository tournamentMatches;
  private final TournamentAccess access;
  private final TournamentFormats formats;
  private final GroupService groupService;
  private final UserService userService;
  private final ProfileService profileService;
  private final RatingService ratingService;

  public TournamentDetailsAssembler(
      TournamentEntryRepository entries,
      TournamentMatchRepository tournamentMatches,
      TournamentAccess access,
      TournamentFormats formats,
      GroupService groupService,
      UserService userService,
      ProfileService profileService,
      RatingService ratingService) {
    this.entries = entries;
    this.tournamentMatches = tournamentMatches;
    this.access = access;
    this.formats = formats;
    this.groupService = groupService;
    this.userService = userService;
    this.profileService = profileService;
    this.ratingService = ratingService;
  }

  TournamentDetails assemble(Tournament tournament, Long viewerId) {
    List<Entrant> entrants = entrantsOf(tournament.getId());
    boolean entered = entrants.stream().anyMatch(entrant -> entrant.userId().equals(viewerId));
    boolean canManage = access.canManage(viewerId, tournament);
    boolean full = isFull(tournament, entrants.size());
    return new TournamentDetails(
        tournament.getId(),
        tournament.getName(),
        tournament.getFormat(),
        tournament.getStatus(),
        tournament.getStartsOn(),
        entrants.size(),
        entered,
        winnerOf(tournament, entrants),
        tournament.getGroupId(),
        canManage,
        !entered && !full && mayEnter(tournament, viewerId),
        canManage && isUnplayed(tournament),
        full,
        entrants);
  }

  // Seeded order once drawn; until then the order people entered in.
  private List<Entrant> entrantsOf(Long tournamentId) {
    List<TournamentEntry> entered =
        entries.findByTournamentIdOrderByCreatedAtAscIdAsc(tournamentId);
    List<Long> userIds = entered.stream().map(TournamentEntry::getUserId).toList();
    Map<Long, String> names = userService.displayNames(userIds);
    Map<Long, PlayerRating> ratings = ratingService.currentOf(userIds);
    Stream<Entrant> entrants =
        entered.stream()
            .map(entry -> {
              PlayerRating rating = ratings.get(entry.getUserId());
              return new Entrant(
                  entry.getUserId(),
                  names.get(entry.getUserId()),
                  rating.rating(),
                  rating.provisional(),
                  entry.getSeed());
            });
    return entrants
        .sorted(Comparator.comparing(Entrant::seed, Comparator.nullsLast(Integer::compare)))
        .toList();
  }

  private boolean isFull(Tournament tournament, int entrantCount) {
    return tournament.isOpen() && entrantCount >= formats.of(tournament.getFormat()).maxEntrants();
  }

  private boolean mayEnter(Tournament tournament, Long viewerId) {
    return tournament.isOpen()
        && groupService.isMember(viewerId, tournament.getGroupId())
        && profileService.exists(viewerId);
  }

  private boolean isUnplayed(Tournament tournament) {
    return tournamentMatches
        .findByTournamentIdOrderByRoundAscPositionAsc(tournament.getId())
        .stream()
        .noneMatch(TournamentMatch::isPlayed);
  }

  private static TournamentPlayer winnerOf(Tournament tournament, List<Entrant> entrants) {
    return entrants.stream()
        .filter(entrant -> entrant.userId().equals(tournament.getWinnerId()))
        .map(entrant -> new TournamentPlayer(entrant.userId(), entrant.displayName()))
        .findFirst()
        .orElse(null);
  }
}
