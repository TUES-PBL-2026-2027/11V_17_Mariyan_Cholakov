package bg.deuce.reliability.domain;

/** Why a score moved. The names are what the {@code reliability_events.kind} column stores. */
public enum ReliabilityKind {
  PLAYED(ReliabilityRules.PLAYED_CHANGE),
  LATE_CANCEL(ReliabilityRules.LATE_CANCEL_CHANGE),
  NO_SHOW(ReliabilityRules.NO_SHOW_CHANGE);

  private final int change;

  ReliabilityKind(int change) {
    this.change = change;
  }

  /** How many points the score moves; negative for a penalty. */
  public int change() {
    return change;
  }
}
