package bg.deuce.tournament.service;

import bg.deuce.match.domain.TournamentScore;
import bg.deuce.tournament.domain.Bracket;
import bg.deuce.tournament.domain.BracketMatch;
import bg.deuce.tournament.domain.BracketPlayer;
import bg.deuce.tournament.domain.BracketRound;
import bg.deuce.tournament.domain.BracketViewer;
import bg.deuce.tournament.domain.DecidedMatches;
import bg.deuce.tournament.domain.Standing;
import bg.deuce.tournament.domain.TableRow;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentFormat;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import bg.deuce.user.service.UserService;
import java.time.Clock;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Turns a tournament's draw into the bracket one viewer sees, in a fixed number of queries. */
@Component
public class BracketAssembler {

  private final TournamentMatchRepository tournamentMatches;
  private final DrawReader reader;
  private final TournamentAccess access;
  private final TournamentFormats formats;
  private final UserService userService;
  private final Clock clock;

  public BracketAssembler(
      TournamentMatchRepository tournamentMatches,
      DrawReader reader,
      TournamentAccess access,
      TournamentFormats formats,
      UserService userService,
      Clock clock) {
    this.tournamentMatches = tournamentMatches;
    this.reader = reader;
    this.access = access;
    this.formats = formats;
    this.userService = userService;
    this.clock = clock;
  }

  // What every match of one bracket is rendered with.
  private record Context(
      List<TournamentMatch> draw,
      Map<Long, TournamentScore> scores,
      Map<Long, BracketPlayer> players,
      Set<Long> openable,
      BracketViewer viewer) {}

  Bracket assemble(Tournament tournament, Long viewerId) {
    List<TournamentMatch> draw =
        tournamentMatches.findByTournamentIdOrderByRoundAscPositionAsc(tournament.getId());
    // Before the draw there is nothing to show.
    if (draw.isEmpty()) {
      return new Bracket(List.of(), null, null);
    }
    Map<Long, TournamentScore> scores = reader.scoresOf(draw);
    DecidedMatches played = reader.read(tournament.getId(), draw, scores);
    var viewer =
        new BracketViewer(
            viewerId,
            access.canManage(viewerId, tournament),
            tournament.isRunning(),
            clock.instant());
    var context =
        new Context(
            draw, scores, playersOf(played.seeds()), reader.openableBy(viewerId, scores), viewer);
    TournamentFormat format = formats.of(tournament.getFormat());
    return new Bracket(
        rounds(format, context), table(format, played, context), nextOf(viewerId, draw));
  }

  private Map<Long, BracketPlayer> playersOf(Map<Long, Integer> seeds) {
    Map<Long, String> names = userService.displayNames(seeds.keySet());
    return seeds.keySet().stream()
        .collect(
            Collectors.toMap(
                Function.identity(), id -> new BracketPlayer(id, names.get(id), seeds.get(id))));
  }

  private static List<BracketRound> rounds(TournamentFormat format, Context context) {
    int count = context.draw().getLast().at().round();
    return context.draw().stream()
        .collect(Collectors.groupingBy(match -> match.at().round()))
        .entrySet()
        .stream()
        .sorted(Map.Entry.comparingByKey())
        .map(round ->
            new BracketRound(
                round.getKey(),
                format.roundName(round.getKey(), count),
                round.getValue().stream().map(match -> view(match, context)).toList()))
        .toList();
  }

  private static BracketMatch view(TournamentMatch match, Context context) {
    TournamentScore score = context.scores().get(match.getMatchId());
    BracketViewer viewer = context.viewer();
    return new BracketMatch(
        match.getId(),
        match.at().round(),
        match.at().position(),
        context.players().get(match.getPlayer1Id()),
        context.players().get(match.getPlayer2Id()),
        feedersOf(match, context.draw()),
        match.slot().courtLabel(),
        match.slot().startsAt(),
        match.slot().endsAt(),
        match.getMatchId(),
        score == null ? null : score.status(),
        score == null ? List.of() : score.setsFrom(match.getPlayer1Id()),
        match.getWinnerId(),
        match.isWalkover(),
        viewer.isLive(match),
        viewer.canEnterResult(match),
        viewer.canConfirm(score),
        viewer.canGiveWalkover(match),
        viewer.canMove(match),
        context.openable().contains(match.getMatchId()));
  }

  private static List<Long> feedersOf(TournamentMatch match, List<TournamentMatch> draw) {
    return draw.stream()
        .filter(other -> match.getId().equals(other.getNextMatchId()))
        .map(TournamentMatch::getId)
        .toList();
  }

  private static List<TableRow> table(
      TournamentFormat format, DecidedMatches played, Context context) {
    List<Standing> standings = format.standings(played);
    if (standings == null) {
      return null;
    }
    return standings.stream()
        .map(line -> TableRow.of(line, context.players().get(line.userId())))
        .toList();
  }

  private static Long nextOf(Long viewerId, List<TournamentMatch> draw) {
    return draw.stream()
        .filter(match -> match.isPlayer(viewerId) && !match.isDecided())
        .min(Comparator.comparing(match -> match.slot().startsAt()))
        .map(TournamentMatch::getId)
        .orElse(null);
  }
}
