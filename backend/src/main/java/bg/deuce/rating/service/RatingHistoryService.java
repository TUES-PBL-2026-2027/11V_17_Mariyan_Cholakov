package bg.deuce.rating.service;

import bg.deuce.rating.domain.PlayerRatingHistory;
import bg.deuce.rating.domain.Rating;
import bg.deuce.rating.domain.RatingNotFoundException;
import bg.deuce.rating.repository.RatingHistoryRepository;
import bg.deuce.rating.repository.RatingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads how a player's rating got where it is. */
@Service
public class RatingHistoryService {

  private final RatingRepository ratings;
  private final RatingHistoryRepository history;

  public RatingHistoryService(RatingRepository ratings, RatingHistoryRepository history) {
    this.ratings = ratings;
    this.history = history;
  }

  /**
   * Throws {@link RatingNotFoundException} when the player has no rating. Only the player
   * themselves gets the ids of the matches.
   */
  @Transactional(readOnly = true)
  public PlayerRatingHistory historyOf(Long userId, Long viewerId) {
    Rating current = ratings.findByUserId(userId).orElseThrow(RatingNotFoundException::new);
    PlayerRatingHistory full =
        PlayerRatingHistory.of(current, history.findByUserIdOrderByIdAsc(userId));
    return userId.equals(viewerId) ? full : full.withoutMatchIds();
  }
}
