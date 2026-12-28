package bg.deuce.tournament.repository;

import bg.deuce.tournament.domain.TournamentEntry;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TournamentEntryRepository extends JpaRepository<TournamentEntry, Long> {

  List<TournamentEntry> findByTournamentIdOrderByCreatedAtAscIdAsc(Long tournamentId);

  List<TournamentEntry> findByTournamentIdIn(Collection<Long> tournamentIds);

  Optional<TournamentEntry> findByTournamentIdAndUserId(Long tournamentId, Long userId);

  boolean existsByTournamentIdAndUserId(Long tournamentId, Long userId);

  long countByTournamentId(Long tournamentId);
}
