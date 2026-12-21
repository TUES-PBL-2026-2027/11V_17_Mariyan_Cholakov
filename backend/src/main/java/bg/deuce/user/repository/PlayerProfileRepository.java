package bg.deuce.user.repository;

import bg.deuce.user.domain.PlayerProfile;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlayerProfileRepository extends JpaRepository<PlayerProfile, Long> {

  // The district comes with the profile: open-in-view is off, so the response could not load it
  // lazily after the transaction ends.
  @EntityGraph(attributePaths = "district")
  Optional<PlayerProfile> findByUserId(Long userId);

  // A query without the district, so the row can be locked without joining anything in. Two score
  // changes for the same player at once run one after the other and neither is lost.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT p FROM PlayerProfile p WHERE p.userId = :userId")
  Optional<PlayerProfile> findByUserIdForUpdate(@Param("userId") Long userId);
}
