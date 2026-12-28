package bg.deuce.match.domain;

/**
 * What a player says when disputing a score. The proposal is the score they say is right, from the
 * first side's point of view like the match's own sets. A wrong score comes with one, and a match
 * that was not played has none.
 */
public record DisputeReport(DisputeReason reason, String comment, Score proposal) {

  public DisputeReport {
    if (reason == DisputeReason.OTHER) {
      throw new InvalidMatchException("Say whether the score is wrong or the match was not played");
    }
    if (reason == DisputeReason.WRONG_SCORE && proposal == null) {
      throw new InvalidMatchException("A dispute about a wrong score needs the score you propose");
    }
    // Refused rather than dropped, so nobody thinks their score was sent.
    if (reason == DisputeReason.DIDNT_PLAY && proposal != null) {
      throw new InvalidMatchException("A match that was not played has no score to propose");
    }
  }
}
