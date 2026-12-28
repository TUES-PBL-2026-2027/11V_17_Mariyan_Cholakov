package bg.deuce.tournament.domain;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Gives every match of a draw a court and a time. Courts are filled in rounds: a round starts only
 * when the one before it has ended, so no match comes before those that feed it.
 */
public final class MatchScheduler {

  private static final ZoneId ZONE = ZoneId.of("Europe/Sofia");

  /** The slot of each pairing; the pairings come ordered by round. */
  public Map<BracketPosition, Slot> schedule(List<Pairing> pairings, DrawSettings settings) {
    var slots = new LinkedHashMap<BracketPosition, Slot>();
    var turn = new Turn();
    int round = 0;
    for (Pairing pairing : pairings) {
      boolean newRound = pairing.at().round() != round;
      if (newRound || !turn.takes(pairing, settings.courts())) {
        turn.next(round != 0);
        round = pairing.at().round();
      }
      int court = turn.add(pairing);
      slots.put(pairing.at(), slotOf(turn.number, court, settings));
    }
    return slots;
  }

  private static Slot slotOf(int turn, int court, DrawSettings settings) {
    LocalDate day = settings.startsOn();
    int inDay = turn;
    while (inDay >= turnsOn(day, settings)) {
      inDay -= turnsOn(day, settings);
      day = day.plusDays(1);
    }
    // Added on the timeline, not the wall clock: the day the clocks go forward skips an hour, and
    // two turns would otherwise land on the same instant.
    Instant start =
        firstStartOn(day, settings).plus(settings.matchLength().multipliedBy(inDay)).toInstant();
    return new Slot("Court " + court, start, start.plus(settings.matchLength()));
  }

  // How many matches fit one after another on a court, which the clock changes shift by one.
  private static int turnsOn(LocalDate day, DrawSettings settings) {
    ZonedDateTime end = day.atTime(DrawSettings.DAY_ENDS_AT).atZone(ZONE);
    return (int)
        Duration.between(firstStartOn(day, settings), end).dividedBy(settings.matchLength());
  }

  private static ZonedDateTime firstStartOn(LocalDate day, DrawSettings settings) {
    return day.atTime(settings.firstMatchAt()).atZone(ZONE);
  }

  // The matches being played at the same time.
  private static final class Turn {

    private final Set<Long> players = new HashSet<>();
    private final List<Pairing> matches = new ArrayList<>();
    private int number;

    private boolean takes(Pairing pairing, int courts) {
      return matches.size() < courts
          && !players.contains(pairing.player1Id())
          && !players.contains(pairing.player2Id());
    }

    private void next(boolean advance) {
      if (advance) {
        number++;
      }
      players.clear();
      matches.clear();
    }

    /** Returns the court, counted from 1. */
    private int add(Pairing pairing) {
      matches.add(pairing);
      if (pairing.player1Id() != null) {
        players.add(pairing.player1Id());
      }
      if (pairing.player2Id() != null) {
        players.add(pairing.player2Id());
      }
      return matches.size();
    }
  }
}
