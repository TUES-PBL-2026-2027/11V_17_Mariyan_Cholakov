package bg.deuce.rating.repository;

import bg.deuce.rating.domain.Rating;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RatingRepository extends JpaRepository<Rating, Long> {

  Optional<Rating> findByUserId(Long userId);

  List<Rating> findByUserIdIn(Collection<Long> userIds);

  // Locks the rows until the transaction ends. Always in user-id order, so two matches that share a
  // player queue up one behind the other instead of deadlocking, and no update is lost.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT r FROM Rating r WHERE r.userId IN :userIds ORDER BY r.userId")
  List<Rating> findAllForUpdate(@Param("userIds") Collection<Long> userIds);
}
