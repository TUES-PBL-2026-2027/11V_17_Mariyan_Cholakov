package bg.deuce.match.domain;

import java.util.Arrays;
import java.util.List;

/** Where a match is in its life, from the score being entered to it counting or not. */
public enum MatchStatus {
  AWAITING_CONFIRMATION(new AwaitingConfirmation(), false),
  CONFIRMED(new Confirmed(), true),
  DISPUTED(new Disputed(), false),
  RESOLVED(new Resolved(), true),
  VOIDED(new Voided(), false);

  private final MatchState state;
  private final boolean counts;

  MatchStatus(MatchState state, boolean counts) {
    this.state = state;
    this.counts = counts;
  }

  MatchState state() {
    return state;
  }

  /** Whether a match in this status counts, which is what ratings are built from. */
  public boolean counts() {
    return counts;
  }

  /** The statuses that count, for a query that must leave the others out. */
  public static List<MatchStatus> counting() {
    return Arrays.stream(values()).filter(MatchStatus::counts).toList();
  }
}
