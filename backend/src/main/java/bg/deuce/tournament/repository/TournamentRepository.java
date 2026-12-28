package bg.deuce.tournament.repository;

import bg.deuce.tournament.domain.Tournament;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TournamentRepository extends JpaRepository<Tournament, Long> {

  // Every change to a tournament takes this lock first, so two of them run one after the other.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT t FROM Tournament t WHERE t.id = :id")
  Optional<Tournament> findByIdForUpdate(@Param("id") Long id);

  List<Tournament> findByGroupIdOrderByCreatedAtDescIdDesc(Long groupId);

  // One statement, so a draw made at the same moment is waited for and then left alone.
  @Modifying(flushAutomatically = true)
  @Query(
      """
      DELETE FROM Tournament t
      WHERE t.groupId = :groupId AND t.status = bg.deuce.tournament.domain.TournamentStatus.OPEN
      """)
  void deleteOpenOfGroup(@Param("groupId") Long groupId);
}
