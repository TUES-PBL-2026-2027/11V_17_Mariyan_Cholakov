package bg.deuce.tournament.service;

import bg.deuce.common.TournamentDrawnEvent;
import bg.deuce.rating.domain.PlayerRating;
import bg.deuce.rating.service.RatingService;
import bg.deuce.tournament.domain.Bracket;
import bg.deuce.tournament.domain.BracketPosition;
import bg.deuce.tournament.domain.DrawRequested;
import bg.deuce.tournament.domain.DrawSettings;
import bg.deuce.tournament.domain.MatchScheduler;
import bg.deuce.tournament.domain.Pairing;
import bg.deuce.tournament.domain.Placement;
import bg.deuce.tournament.domain.Seeding;
import bg.deuce.tournament.domain.Slot;
import bg.deuce.tournament.domain.SlotRules;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentDates;
import bg.deuce.tournament.domain.TournamentEntry;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.repository.TournamentEntryRepository;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Making the draw: seeding the entrants, pairing them and giving every match its slot. */
@Service
public class DrawService {

  private final TournamentAccess access;
  private final TournamentEntryRepository entries;
  private final TournamentMatchRepository tournamentMatches;
  private final TournamentFormats formats;
  private final MatchScheduler scheduler;
  private final RatingService ratingService;
  private final BracketAssembler assembler;
  private final ApplicationEventPublisher events;
  private final Clock clock;

  public DrawService(
      TournamentAccess access,
      TournamentEntryRepository entries,
      TournamentMatchRepository tournamentMatches,
      TournamentFormats formats,
      MatchScheduler scheduler,
      RatingService ratingService,
      BracketAssembler assembler,
      ApplicationEventPublisher events,
      Clock clock) {
    this.access = access;
    this.entries = entries;
    this.tournamentMatches = tournamentMatches;
    this.formats = formats;
    this.scheduler = scheduler;
    this.ratingService = ratingService;
    this.assembler = assembler;
    this.events = events;
    this.clock = clock;
  }

  @Transactional
  public Bracket draw(Long userId, Long tournamentId, DrawRequested requested) {
    Tournament tournament = access.findForManaging(userId, tournamentId);
    tournament.requireOpen();
    DrawSettings settings = requested.on(tournament.getStartsOn());
    tournament.start(settings.startsOn(), LocalDate.now(clock.withZone(TournamentDates.ZONE)));
    List<Long> seeded = seed(tournamentId);
    List<Pairing> pairings = formats.of(tournament.getFormat()).generate(seeded);
    Map<BracketPosition, Slot> slots = scheduler.schedule(pairings, settings);
    SlotRules.requireDrawnAhead(slots.values(), clock.instant());
    save(tournamentId, pairings, slots);
    events.publishEvent(new TournamentDrawnEvent(tournamentId, seeded));
    return assembler.assemble(tournament, userId);
  }

  private List<Long> seed(Long tournamentId) {
    List<TournamentEntry> entered =
        entries.findByTournamentIdOrderByCreatedAtAscIdAsc(tournamentId);
    Map<Long, PlayerRating> ratings =
        ratingService.currentOf(entered.stream().map(TournamentEntry::getUserId).toList());
    return Seeding.apply(entered, entry -> ratings.get(entry.getUserId()).rating());
  }

  // Last round first, so a match can point at the one its winner goes to.
  private void save(Long tournamentId, List<Pairing> pairings, Map<BracketPosition, Slot> slots) {
    var ids = new HashMap<BracketPosition, Long>();
    for (Pairing pairing : pairings.reversed()) {
      var placement = new Placement(slots.get(pairing.at()), ids.get(pairing.next()));
      TournamentMatch match = TournamentMatch.drawn(tournamentId, pairing, placement);
      ids.put(pairing.at(), tournamentMatches.save(match).getId());
    }
  }
}
