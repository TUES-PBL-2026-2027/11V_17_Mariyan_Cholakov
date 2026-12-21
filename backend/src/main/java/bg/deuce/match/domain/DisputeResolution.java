package bg.deuce.match.domain;

/** How a dispute ended: the entered score stands, the proposed one replaces it, or none counts. */
public enum DisputeResolution {
  KEPT_SCORE,
  USED_PROPOSAL,
  VOIDED
}
