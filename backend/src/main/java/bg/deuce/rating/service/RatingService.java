package bg.deuce.rating.service;

import bg.deuce.rating.domain.PlayerRating;
import bg.deuce.rating.domain.Rating;
import bg.deuce.rating.domain.RatingNotFoundException;
import bg.deuce.rating.domain.StartingRating;
import bg.deuce.rating.repository.RatingRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creates and reads player ratings. */
@Service
public class RatingService {

  private final RatingRepository ratings;
  private final Clock clock;

  public RatingService(RatingRepository ratings, Clock clock) {
    this.ratings = ratings;
    this.clock = clock;
  }

  /** Gives a new player their starting rating. Joins the caller's transaction. */
  @Transactional
  public Rating seedFor(Long userId, BigDecimal ntrp) {
    return ratings.save(Rating.seed(userId, StartingRating.fromNtrp(ntrp), clock.instant()));
  }

  /** Ratings by user id, in one query. Ids without a rating are left out. */
  @Transactional(readOnly = true)
  public Map<Long, PlayerRating> currentOf(Collection<Long> userIds) {
    return ratings.findByUserIdIn(userIds).stream()
        .collect(Collectors.toMap(Rating::getUserId, PlayerRating::of));
  }

  /** Throws {@link RatingNotFoundException} when the player has no rating. */
  @Transactional(readOnly = true)
  public PlayerRating currentOf(Long userId) {
    return ratings
        .findByUserId(userId)
        .map(PlayerRating::of)
        .orElseThrow(RatingNotFoundException::new);
  }
}
