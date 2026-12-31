package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

/**
 * A game as the feed lists it. {@code joined} is whether the caller has a place in it, and {@code
 * players} are those in it, in the order they joined.
 */
public record FeedItem(
    Long id,
    Long clubId,
    String clubName,
    GameFormat format,
    Instant startsAt,
    Instant endsAt,
    BigDecimal levelMin,
    BigDecimal levelMax,
    int freeSpots,
    int capacity,
    Long groupId,
    boolean courtBooked,
    boolean joined,
    BigDecimal distanceKm,
    String note,
    List<FeedPlayer> players) {

  private static final int METERS_TO_KM_SHIFT = 3;

  public static FeedItem from(FeedRow row, List<FeedPlayer> players) {
    GameFormat format = row.getFormat();
    return new FeedItem(
        row.getId(),
        row.getClubId(),
        row.getClubName(),
        format,
        row.getStartsAt(),
        row.getEndsAt(),
        row.getLevelMin(),
        row.getLevelMax(),
        format.freeSpots((int) row.getPlayers()),
        format.capacity(),
        row.getGroupId(),
        row.getCourtBooked(),
        row.getJoined(),
        kilometres(row.getDistanceMeters()),
        row.getNote(),
        players);
  }

  // One decimal is as precise as "the centre of your district" deserves.
  private static BigDecimal kilometres(double meters) {
    return BigDecimal.valueOf(meters)
        .movePointLeft(METERS_TO_KM_SHIFT)
        .setScale(1, RoundingMode.HALF_UP);
  }
}
