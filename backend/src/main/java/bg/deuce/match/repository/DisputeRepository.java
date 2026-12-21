package bg.deuce.match.repository;

import bg.deuce.match.domain.Dispute;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DisputeRepository extends JpaRepository<Dispute, Long> {

  Optional<Dispute> findByMatchId(Long matchId);

  // One query for a whole page of matches.
  List<Dispute> findByMatchIdIn(Collection<Long> matchIds);
}
