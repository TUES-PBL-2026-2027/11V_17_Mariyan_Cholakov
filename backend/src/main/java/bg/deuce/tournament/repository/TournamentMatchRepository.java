package bg.deuce.tournament.repository;

import bg.deuce.tournament.domain.TournamentMatch;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TournamentMatchRepository extends JpaRepository<TournamentMatch, Long> {

  List<TournamentMatch> findByTournamentIdOrderByRoundAscPositionAsc(Long tournamentId);

  // Only the id: the rows themselves must not be read before the tournament is locked.
  @Query("SELECT m.tournamentId FROM TournamentMatch m WHERE m.matchId = :matchId")
  Optional<Long> findTournamentIdByMatchId(@Param("matchId") Long matchId);
}
