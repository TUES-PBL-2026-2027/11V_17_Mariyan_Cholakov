package bg.deuce.rating.service;

import bg.deuce.rating.domain.Rating;
import bg.deuce.rating.domain.StartingRating;
import bg.deuce.rating.repository.RatingRepository;
import java.math.BigDecimal;
import java.time.Clock;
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
}
