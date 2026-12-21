package bg.deuce.match.domain;

/**
 * What a player says when disputing a score. The proposal is the score they say is right, from the
 * first side's point of view like the match's own sets; it may be null unless the reason is a wrong
 * score.
 */
public record DisputeReport(DisputeReason reason, String comment, Score proposal) {

  public DisputeReport {
    if (reason == DisputeReason.WRONG_SCORE && proposal == null) {
      throw new InvalidMatchException("A dispute about a wrong score needs the score you propose");
    }
  }
}
