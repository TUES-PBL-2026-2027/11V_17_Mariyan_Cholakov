package bg.deuce.ranking.domain;

/** Reads the {@code key} of a ranking request, for the scopes that need one. */
public final class RankingKeys {

  private RankingKeys() {}

  /** The key as a whole number; a missing or non-numeric key is the caller's mistake. */
  public static long requireNumber(String key) {
    if (key == null || key.isBlank()) {
      throw new InvalidRankingKeyException("This ranking needs a key");
    }
    try {
      return Long.parseLong(key.strip());
    } catch (NumberFormatException e) {
      throw new InvalidRankingKeyException("The key must be a number, got: " + key);
    }
  }

  /** The key as one of the minimum ages in {@link RankingRules#AGE_GROUPS}. */
  public static long requireAgeGroup(String key) {
    long minimumAge = requireNumber(key);
    if (!RankingRules.AGE_GROUPS.contains(minimumAge)) {
      throw new InvalidRankingKeyException("The age must be one of " + RankingRules.AGE_GROUPS);
    }
    return minimumAge;
  }
}
