package bg.deuce.user.repository;

import bg.deuce.user.domain.PlayerProfile;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlayerProfileRepository extends JpaRepository<PlayerProfile, Long> {

  // The district comes with the profile: open-in-view is off, so the response could not load it
  // lazily after the transaction ends.
  @EntityGraph(attributePaths = "district")
  Optional<PlayerProfile> findByUserId(Long userId);
}
