package bg.deuce.game.web;

import bg.deuce.game.domain.FeedFilter;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.Instant;

/** The query string of the feed. Everything is optional. */
// "near=me" is the only mode: distances are always measured from the caller's own district.
public record FeedRequest(
    @Pattern(regexp = "me") String near,
    BigDecimal levelMin,
    BigDecimal levelMax,
    Instant from,
    Instant to,
    Long groupId,
    Integer minReliability,
    Integer maxDistanceKm,
    Integer page,
    Integer size) {

  FeedFilter toFilter() {
    return new FeedFilter(
        levelMin, levelMax, from, to, groupId, minReliability, maxDistanceKm, page, size);
  }
}
