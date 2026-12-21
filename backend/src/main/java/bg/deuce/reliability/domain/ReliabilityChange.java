package bg.deuce.reliability.domain;

/**
 * One change of one player's score for one game. {@code reportedBy} is the other player for a
 * no-show and null when the system records the change itself.
 */
public record ReliabilityChange(
    Long userId, Long gamePostId, ReliabilityKind kind, Long reportedBy) {

  public static ReliabilityChange played(Long userId, Long gamePostId) {
    return new ReliabilityChange(userId, gamePostId, ReliabilityKind.PLAYED, null);
  }

  public static ReliabilityChange lateCancel(Long userId, Long gamePostId) {
    return new ReliabilityChange(userId, gamePostId, ReliabilityKind.LATE_CANCEL, null);
  }

  public static ReliabilityChange noShow(Long userId, Long gamePostId, Long reportedBy) {
    return new ReliabilityChange(userId, gamePostId, ReliabilityKind.NO_SHOW, reportedBy);
  }
}
