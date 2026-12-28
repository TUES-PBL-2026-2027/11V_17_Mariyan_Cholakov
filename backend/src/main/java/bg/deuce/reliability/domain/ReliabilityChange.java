package bg.deuce.reliability.domain;

/** One change of one player's score for one game. */
public record ReliabilityChange(Long userId, Long gamePostId, ReliabilityKind kind) {

  public static ReliabilityChange played(Long userId, Long gamePostId) {
    return new ReliabilityChange(userId, gamePostId, ReliabilityKind.PLAYED);
  }

  public static ReliabilityChange lateCancel(Long userId, Long gamePostId) {
    return new ReliabilityChange(userId, gamePostId, ReliabilityKind.LATE_CANCEL);
  }
}
