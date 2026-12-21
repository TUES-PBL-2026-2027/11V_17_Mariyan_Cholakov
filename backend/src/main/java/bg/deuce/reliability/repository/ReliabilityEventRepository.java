package bg.deuce.reliability.repository;

import bg.deuce.reliability.domain.ReliabilityEvent;
import bg.deuce.reliability.domain.ReliabilityKind;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReliabilityEventRepository extends JpaRepository<ReliabilityEvent, Long> {

  boolean existsByUserIdAndGamePostIdAndKind(Long userId, Long gamePostId, ReliabilityKind kind);
}
