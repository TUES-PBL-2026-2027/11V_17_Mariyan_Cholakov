package bg.deuce.game.domain;

import bg.deuce.rating.domain.Ntrp;
import bg.deuce.user.domain.PlayerProfile;
import java.math.BigDecimal;
import java.time.Instant;

/** Which filters the feed accepts and what stands in for the ones left out. */
public final class FeedRules {

  public static final int NEARBY_RADIUS_METERS = 5_000;
  public static final int DEFAULT_PAGE_SIZE = 20;
  public static final int MAX_PAGE_SIZE = 50;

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
    return new FeedFilter(
        levelMin,
        levelMax,
        from,
        to,
        filter.groupId(),
        minReliability(filter.minReliability()),
        page(filter.page()),
        size(filter.size()));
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

  /** A null page is the first one. */
  static int page(Integer requested) {
    if (requested == null) {
      return 0;
    }
    if (requested < 0) {
      throw new InvalidFeedFilterException("The page number cannot be negative");
    }
    return requested;
  }

  /** A null size is the default one. */
  static int size(Integer requested) {
    if (requested == null) {
      return DEFAULT_PAGE_SIZE;
    }
    if (requested < 1 || requested > MAX_PAGE_SIZE) {
      throw new InvalidFeedFilterException("The page size must be between 1 and " + MAX_PAGE_SIZE);
    }
    return requested;
  }
}
