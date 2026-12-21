package bg.deuce.match.repository;

import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchStatus;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MatchRepository extends JpaRepository<Match, Long> {

  boolean existsByGamePostId(Long gamePostId);

  // Empty for a missing match and for a match without a group.
  @Query("SELECT m.groupId FROM Match m WHERE m.id = :id AND m.groupId IS NOT NULL")
  Optional<Long> findGroupIdById(@Param("id") Long id);

  // Locks the match row until the transaction ends, so a confirmation and a dispute at the same
  // moment run one after the other. A query, not findById: findById joins the sets and players in,
  // and PostgreSQL refuses to lock the nullable side of an outer join. Here they load afterwards.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT m FROM Match m WHERE m.id = :id")
  Optional<Match> findByIdForUpdate(@Param("id") Long id);

  // For a group being deleted: same lock as findByIdForUpdate, so a confirmation or a dispute
  // running at the moment finishes first and its result is what gets voided.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query(
      "SELECT m FROM Match m WHERE m.groupId = :groupId AND m.status = bg.deuce.match.domain.MatchStatus.DISPUTED")
  List<Match> findDisputedOfGroupForUpdate(@Param("groupId") Long groupId);

  // A player has one row per match, so the join adds no duplicates. The newest match comes first.
  @Query(
      """
      SELECT m FROM Match m JOIN m.players p
      WHERE p.userId = :userId AND m.status IN :statuses
      ORDER BY m.playedAt DESC, m.id DESC
      """)
  Slice<Match> findOfPlayer(
      @Param("userId") Long userId,
      @Param("statuses") Collection<MatchStatus> statuses,
      Pageable pageable);
}
