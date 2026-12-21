package bg.deuce.match.domain;

/** Where a match is in its life, from the score being entered to it counting or not. */
public enum MatchStatus {
  AWAITING_CONFIRMATION,
  CONFIRMED,
  DISPUTED,
  RESOLVED,
  VOIDED
}
