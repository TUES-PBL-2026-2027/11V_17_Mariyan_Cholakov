package bg.deuce.game.domain;

import java.math.BigDecimal;
import java.time.Instant;

/** One row of the feed query. */
public interface FeedRow {

  Long getId();

  Long getClubId();

  String getClubName();

  GameFormat getFormat();

  Instant getStartsAt();

  Instant getEndsAt();

  BigDecimal getLevelMin();

  BigDecimal getLevelMax();

  Long getGroupId();

  boolean getCourtBooked();

  long getPlayers();

  boolean getJoined();

  double getDistanceMeters();

  String getNote();
}
