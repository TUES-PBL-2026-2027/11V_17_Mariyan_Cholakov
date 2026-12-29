package bg.deuce.rating.repository;

import bg.deuce.rating.domain.RatingHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RatingHistoryRepository extends JpaRepository<RatingHistory, Long> {

  boolean existsByMatchId(Long matchId);

  // By id, given while the player's rating row is locked, so it follows the order the rating moved
  // in. created_at is when the transaction began, which may be before the lock was had.
  List<RatingHistory> findByUserIdOrderByIdAsc(Long userId);
}
