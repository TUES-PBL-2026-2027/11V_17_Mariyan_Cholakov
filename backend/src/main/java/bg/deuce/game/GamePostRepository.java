package bg.deuce.game;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GamePostRepository extends JpaRepository<GamePost, Long> {

  // Locks the game row until the transaction ends. Joining, leaving and cancelling take it first,
  // so two players after the last place run one after the other and the second sees it taken.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT g FROM GamePost g WHERE g.id = :id")
  Optional<GamePost> findByIdForUpdate(@Param("id") Long id);

  boolean existsByShareCode(String shareCode);
}
