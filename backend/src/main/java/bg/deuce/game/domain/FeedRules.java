package bg.deuce.game.domain;

import bg.deuce.common.Paging;
import bg.deuce.rating.domain.Ntrp;
import bg.deuce.user.domain.PlayerProfile;
import java.math.BigDecimal;
import java.time.Instant;

/** Which filters the feed accepts and what stands in for the ones left out. */
public final class FeedRules {

  public static final int MIN_DISTANCE_KM = 1;

  // Wider than Sofia, so it is the same as no limit and the query needs no special case.
  public static final int MAX_DISTANCE_KM = 100;

  // Far beyond any real game, and well inside what a timestamp column can hold.
  public static final Instant EARLIEST_DATE = Instant.parse("2000-01-01T00:00:00Z");
  public static final Instant LATEST_DATE = Instant.parse("2100-01-01T00:00:00Z");

  private FeedRules() {}

  /** Returns the filter with every default filled in (except the group), or throws. */
  public static FeedFilter check(FeedFilter filter) {
    BigDecimal levelMin = level(filter.levelMin(), Ntrp.MIN);
    BigDecimal levelMax = level(filter.levelMax(), Ntrp.MAX);
    if (levelMin.compareTo(levelMax) > 0) {
      throw new InvalidFeedFilterException("The lowest level cannot be above the highest");
    }
    Instant from = date(filter.from(), EARLIEST_DATE);
    Instant to = date(filter.to(), LATEST_DATE);
    if (from.isAfter(to)) {
      throw new InvalidFeedFilterException("\"from\" cannot be after \"to\"");
    }
    Paging paging = Paging.of(filter.page(), filter.size());
    return new FeedFilter(
        levelMin,
        levelMax,
        from,
        to,
        filter.groupId(),
        minReliability(filter.minReliability()),
        maxDistanceKm(filter.maxDistanceKm()),
        paging.page(),
        paging.size());
  }

  // The lowest score is the same as no filter, so the default needs no special case in the query.
  private static int minReliability(Integer requested) {
    if (requested == null) {
      return PlayerProfile.MIN_RELIABILITY;
    }
    if (requested < PlayerProfile.MIN_RELIABILITY || requested > PlayerProfile.MAX_RELIABILITY) {
      throw new InvalidFeedFilterException(
          "The reliability must be between %d and %d"
              .formatted(PlayerProfile.MIN_RELIABILITY, PlayerProfile.MAX_RELIABILITY));
    }
    return requested;
  }

  private static int maxDistanceKm(Integer requested) {
    if (requested == null) {
      return MAX_DISTANCE_KM;
    }
    if (requested < MIN_DISTANCE_KM || requested > MAX_DISTANCE_KM) {
      throw new InvalidFeedFilterException(
          "The distance must be between %d and %d km".formatted(MIN_DISTANCE_KM, MAX_DISTANCE_KM));
    }
    return requested;
  }

  private static BigDecimal level(BigDecimal requested, BigDecimal fallback) {
    return requested == null ? fallback : Ntrp.validate(requested);
  }

  private static Instant date(Instant requested, Instant fallback) {
    if (requested == null) {
      return fallback;
    }
    if (requested.isBefore(EARLIEST_DATE) || requested.isAfter(LATEST_DATE)) {
      throw new InvalidFeedFilterException("Dates must be between the years 2000 and 2100");
    }
    return requested;
  }
}
