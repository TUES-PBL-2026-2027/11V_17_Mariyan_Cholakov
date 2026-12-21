package bg.deuce.rating.repository;

import bg.deuce.rating.domain.RatingHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RatingHistoryRepository extends JpaRepository<RatingHistory, Long> {

  boolean existsByMatchId(Long matchId);

  // The id breaks the tie between two rows written in one transaction, which share created_at.
  List<RatingHistory> findByUserIdOrderByCreatedAtAscIdAsc(Long userId);
}
