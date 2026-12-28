package bg.deuce.match.domain;

/** How a dispute ended: the proposed score replaced the entered one, or neither counts. */
public enum DisputeResolution {
  /** Only on disputes settled before the players did it themselves; nothing writes it now. */
  KEPT_SCORE,
  USED_PROPOSAL,
  VOIDED
}
