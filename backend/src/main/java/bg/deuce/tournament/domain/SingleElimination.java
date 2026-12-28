package bg.deuce.tournament.domain;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

/** The loser goes home. Seeds are placed so that the best ones can only meet late. */
public final class SingleElimination implements TournamentFormat {

  private static final int MIN_ENTRANTS = 3;
  private static final int MAX_ENTRANTS = 32;
  private static final int PLAYERS_PER_MATCH = 2;
  // Where whoever had a bye stands.
  private static final int ROUND_AFTER_BYES = 2;

  @Override
  public TournamentFormatType type() {
    return TournamentFormatType.SINGLE_ELIMINATION;
  }

  @Override
  public int minEntrants() {
    return MIN_ENTRANTS;
  }

  @Override
  public int maxEntrants() {
    return MAX_ENTRANTS;
  }

  @Override
  public List<Pairing> generate(List<Long> seededEntrants) {
    requireSize(seededEntrants.size());
    int size = bracketSize(seededEntrants.size());
    int rounds = Integer.numberOfTrailingZeros(size);
    List<Integer> order = seedOrder(size);
    var firstRound = new ArrayList<Pairing>();
    Long[] secondRound = new Long[size / PLAYERS_PER_MATCH];
    for (int index = 0; index < size / PLAYERS_PER_MATCH; index++) {
      var at = new BracketPosition(1, index + 1);
      Long first = entrant(seededEntrants, order.get(PLAYERS_PER_MATCH * index));
      Long second = entrant(seededEntrants, order.get(PLAYERS_PER_MATCH * index + 1));
      if (first == null || second == null) {
        // A bye: no match, the entrant stands in the second round already.
        secondRound[index] = first == null ? second : first;
      } else {
        firstRound.add(new Pairing(at, first, second, at.next()));
      }
    }
    var draw = new ArrayList<>(firstRound);
    for (int round = ROUND_AFTER_BYES; round <= rounds; round++) {
      addRound(draw, new Round(round, rounds, size >> round), secondRound);
    }
    return List.copyOf(draw);
  }

  private record Round(int number, int rounds, int matches) {}

  private static void addRound(List<Pairing> draw, Round round, Long[] byes) {
    for (int position = 1; position <= round.matches(); position++) {
      var at = new BracketPosition(round.number(), position);
      boolean takesByes = round.number() == ROUND_AFTER_BYES;
      Long first = takesByes ? byes[PLAYERS_PER_MATCH * (position - 1)] : null;
      Long second = takesByes ? byes[PLAYERS_PER_MATCH * position - 1] : null;
      BracketPosition next = round.number() < round.rounds() ? at.next() : null;
      draw.add(new Pairing(at, first, second, next));
    }
  }

  // The smallest power of two that holds everyone.
  private static int bracketSize(int entrants) {
    return Integer.highestOneBit(entrants - 1) * PLAYERS_PER_MATCH;
  }

  // The seed numbers from the top of the bracket down. Each doubling gives every seed the opponent
  // that makes the pair add up to the same number, which keeps the best apart the longest.
  private static List<Integer> seedOrder(int size) {
    List<Integer> order = List.of(1);
    while (order.size() < size) {
      int sum = order.size() * PLAYERS_PER_MATCH + 1;
      order = order.stream().flatMap(seed -> Stream.of(seed, sum - seed)).toList();
    }
    return order;
  }

  // Null for a seed number nobody has.
  private static Long entrant(List<Long> seeded, int seed) {
    return seed <= seeded.size() ? seeded.get(seed - 1) : null;
  }

  @Override
  public RoundName roundName(int round, int rounds) {
    return switch (rounds - round) {
      case 0 -> RoundName.FINAL;
      case 1 -> RoundName.SEMIFINALS;
      case 2 -> RoundName.QUARTERFINALS;
      default -> RoundName.ROUND;
    };
  }

  @Override
  public List<Standing> standings(DecidedMatches draw) {
    return null;
  }

  @Override
  public Long champion(DecidedMatches draw) {
    return draw.matches().stream()
        .max(Comparator.comparingInt(match -> match.at().round()))
        .map(TournamentMatch::getWinnerId)
        .orElseThrow(() -> new IllegalStateException("A draw without matches has no winner"));
  }
}
