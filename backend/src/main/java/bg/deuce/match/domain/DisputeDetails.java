package bg.deuce.match.domain;

import java.time.Instant;
import java.util.List;

/** A dispute as the match's viewers see it. The proposed sets are from the first side's view. */
public record DisputeDetails(
    DisputeReason reason,
    String comment,
    List<SetScore> proposedSets,
    Long raisedBy,
    DisputeResolution resolution,
    Instant resolvedAt) {

  public static DisputeDetails of(Dispute dispute) {
    return new DisputeDetails(
        dispute.getReason(),
        dispute.getComment(),
        dispute.getProposedSets(),
        dispute.getRaisedBy(),
        dispute.getResolution(),
        dispute.getResolvedAt());
  }
}
