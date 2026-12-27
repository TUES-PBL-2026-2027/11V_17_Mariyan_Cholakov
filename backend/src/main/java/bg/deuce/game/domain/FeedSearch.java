package bg.deuce.game.domain;

import java.time.Instant;

/** Everything one feed query needs. The filter must already have passed {@link FeedRules#check}. */
public record FeedSearch(Long userId, Long districtId, Instant now, FeedFilter filter) {

  // Stands for "no group filter", because a bare null parameter reaches PostgreSQL without a type.
  // Ids start at 1, and the service refuses a group the caller is not in.
  static final long ANY_GROUP = 0;

  private static final int METERS_IN_KM = 1_000;

  public long groupIdOrAny() {
    return filter.groupId() == null ? ANY_GROUP : filter.groupId();
  }

  public int radiusMeters() {
    return filter.maxDistanceKm() * METERS_IN_KM;
  }

  // One row more than the page shows tells whether another page follows, without a count query.
  public int limit() {
    return filter.size() + 1;
  }

  public long offset() {
    return (long) filter.page() * filter.size();
  }
}
