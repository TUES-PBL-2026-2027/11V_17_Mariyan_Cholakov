package bg.deuce.tournament.domain;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Everyone plays everyone once; the table decides. */
public final class RoundRobin implements TournamentFormat {

  private static final int MIN_ENTRANTS = 3;
  private static final int MAX_ENTRANTS = 8;

  private final RoundRobinTable table = new RoundRobinTable();

  @Override
  public TournamentFormatType type() {
    return TournamentFormatType.ROUND_ROBIN;
  }

  @Override
  public int minEntrants() {
    return MIN_ENTRANTS;
  }

  @Override
  public int maxEntrants() {
    return MAX_ENTRANTS;
  }

  // The circle method: the first stays put, the rest move one seat each round, and those facing
  // each other play. With an odd number an empty seat joins; whoever faces it rests.
  @Override
  public List<Pairing> generate(List<Long> seededEntrants) {
    requireSize(seededEntrants.size());
    List<Long> seats = new ArrayList<>(seededEntrants);
    if (seats.size() % 2 == 1) {
      seats.add(null);
    }
    var draw = new ArrayList<Pairing>();
    for (int round = 1; round < seats.size(); round++) {
      addRound(draw, new Seating(round, seats), seededEntrants);
      Collections.rotate(seats.subList(1, seats.size()), 1);
    }
    return List.copyOf(draw);
  }

  // Who sits where in one round.
  private record Seating(int round, List<Long> seats) {}

  private static void addRound(List<Pairing> draw, Seating seating, List<Long> seeded) {
    List<Long> seats = seating.seats();
    int position = 1;
    for (int seat = 0; seat < seats.size() / 2; seat++) {
      Long one = seats.get(seat);
      Long other = seats.get(seats.size() - 1 - seat);
      if (one != null && other != null) {
        boolean oneIsBetter = seeded.indexOf(one) < seeded.indexOf(other);
        var at = new BracketPosition(seating.round(), position++);
        draw.add(new Pairing(at, oneIsBetter ? one : other, oneIsBetter ? other : one, null));
      }
    }
  }

  @Override
  public RoundName roundName(int round, int rounds) {
    return RoundName.ROUND;
  }

  @Override
  public List<Standing> standings(DecidedMatches draw) {
    return table.of(draw);
  }

  @Override
  public Long champion(DecidedMatches draw) {
    return table.of(draw).getFirst().userId();
  }
}
