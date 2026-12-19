package bg.deuce.rating.repository;

import bg.deuce.rating.domain.Rating;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RatingRepository extends JpaRepository<Rating, Long> {

  Optional<Rating> findByUserId(Long userId);
}
