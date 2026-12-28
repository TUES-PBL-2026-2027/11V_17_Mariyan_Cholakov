package bg.deuce.tournament.domain;

import bg.deuce.match.domain.MatchSet;
import bg.deuce.match.domain.SetScore;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * Orders a round robin: wins, then the match between the two when exactly two are level on wins,
 * then set difference, game difference and seed. A walkover is a win with no sets.
 */
final class RoundRobinTable {

  private static final int FIRST_PLAYER = 1;
  private static final int SECOND_PLAYER = 2;
  private static final int LEVEL_PAIR = 2;

  List<Standing> of(DecidedMatches draw) {
    Map<Long, Tally> tallies =
        draw.seeds().keySet().stream()
            .collect(Collectors.toMap(id -> id, id -> new Tally(id, draw.seeds().get(id))));
    draw.matches().stream()
        .filter(TournamentMatch::isDecided)
        .forEach(match -> count(match, draw.setsOf(match), tallies));
    var table = new ArrayList<Standing>();
    for (Tally tally : ordered(tallies, draw.matches())) {
      table.add(tally.standing(table.size() + 1));
    }
    return List.copyOf(table);
  }

  private static void count(TournamentMatch match, List<SetScore> sets, Map<Long, Tally> tallies) {
    Tally first = tallies.get(match.getPlayer1Id());
    Tally second = tallies.get(match.getPlayer2Id());
    first.result(match.getWinnerId());
    second.result(match.getWinnerId());
    for (SetScore score : sets) {
      MatchSet set = score.toMatchSet();
      first.add(set, FIRST_PLAYER);
      second.add(set, SECOND_PLAYER);
    }
  }

  private static List<Tally> ordered(Map<Long, Tally> tallies, List<TournamentMatch> matches) {
    Map<Integer, List<Tally>> byWins =
        tallies.values().stream()
            .collect(
                Collectors.groupingBy(
                    tally -> tally.wins,
                    () -> new TreeMap<Integer, List<Tally>>(Comparator.reverseOrder()),
                    Collectors.toList()));
    return byWins.values().stream().flatMap(level -> breakTie(level, matches).stream()).toList();
  }

  private static List<Tally> breakTie(List<Tally> level, List<TournamentMatch> matches) {
    Comparator<Tally> byNumbers =
        Comparator.<Tally>comparingInt(tally -> tally.setsWon - tally.setsLost)
            .thenComparingInt(tally -> tally.gamesWon - tally.gamesLost)
            .reversed()
            .thenComparingInt(tally -> tally.seed);
    if (level.size() == LEVEL_PAIR) {
      byNumbers = headToHead(level, matches).thenComparing(byNumbers);
    }
    return level.stream().sorted(byNumbers).toList();
  }

  // Puts the winner of the match between the two first; says nothing while it is not decided.
  private static Comparator<Tally> headToHead(List<Tally> pair, List<TournamentMatch> matches) {
    Long winner =
        matches.stream()
            .filter(match -> match.isPlayer(pair.getFirst().userId))
            .filter(match -> match.isPlayer(pair.getLast().userId))
            .filter(TournamentMatch::isDecided)
            .map(TournamentMatch::getWinnerId)
            .findFirst()
            .orElse(null);
    return Comparator.comparing(tally -> !tally.userId.equals(winner));
  }

  private static final class Tally {

    private final Long userId;
    private final int seed;
    private int played;
    private int wins;
    private int setsWon;
    private int setsLost;
    private int gamesWon;
    private int gamesLost;

    private Tally(Long userId, int seed) {
      this.userId = userId;
      this.seed = seed;
    }

    private void result(Long winnerId) {
      played++;
      if (userId.equals(winnerId)) {
        wins++;
      }
    }

    private void add(MatchSet set, int side) {
      int otherSide = side == FIRST_PLAYER ? SECOND_PLAYER : FIRST_PLAYER;
      if (set.winnerSide() == side) {
        setsWon++;
      } else {
        setsLost++;
      }
      gamesWon += set.gamesWon(side);
      gamesLost += set.gamesWon(otherSide);
    }

    private Standing standing(int position) {
      return new Standing(
          position, userId, played, wins, played - wins, setsWon, setsLost, gamesWon, gamesLost);
    }
  }
}
