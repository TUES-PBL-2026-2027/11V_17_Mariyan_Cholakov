package bg.deuce.match.repository;

import bg.deuce.match.domain.DueMatch;
import bg.deuce.match.domain.GameMatch;
import bg.deuce.match.domain.HeadToHeadCounts;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchStatus;
import bg.deuce.match.domain.Rivals;
import jakarta.persistence.LockModeType;
import java.time.Instant;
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

  // Locks the match row until the transaction ends, so two answers at the same moment run one
  // after the other. A query, not findById: findById joins the sets and players in,
  // and PostgreSQL refuses to lock the nullable side of an outer join. Here they load afterwards.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT m FROM Match m WHERE m.id = :id")
  Optional<Match> findByIdForUpdate(@Param("id") Long id);

  // Oldest deadline first; the partial index matches_due_idx covers exactly this filter. Read on
  // from the last match of the page before, so one that stays due is not read again.
  @Query(
      """
      SELECT new bg.deuce.match.domain.DueMatch(m.id, m.confirmDeadline) FROM Match m
      WHERE m.status IN (
          bg.deuce.match.domain.MatchStatus.AWAITING_CONFIRMATION,
          bg.deuce.match.domain.MatchStatus.DISPUTED)
        AND m.confirmDeadline <= :now
        AND (m.confirmDeadline > :#{#after.confirmDeadline()}
          OR (m.confirmDeadline = :#{#after.confirmDeadline()} AND m.id > :#{#after.id()}))
      ORDER BY m.confirmDeadline, m.id
      """)
  List<DueMatch> findDue(@Param("now") Instant now, @Param("after") DueMatch after, Pageable limit);

  // Same lock as findByIdForUpdate. Empty when a player answered in the meantime: the condition is
  // checked again once the lock is held.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query(
      """
      SELECT m FROM Match m
      WHERE m.id = :id
        AND m.status IN (
          bg.deuce.match.domain.MatchStatus.AWAITING_CONFIRMATION,
          bg.deuce.match.domain.MatchStatus.DISPUTED)
        AND m.confirmDeadline <= :now
      """)
  Optional<Match> findDueForUpdate(@Param("id") Long id, @Param("now") Instant now);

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

  // The match of each game that has one, whatever its status: a result was entered either way.
  @Query(
      """
      SELECT new bg.deuce.match.domain.GameMatch(m.gamePostId, m.id)
      FROM Match m WHERE m.gamePostId IN :gameIds
      """)
  List<GameMatch> findOfGames(@Param("gameIds") Collection<Long> gameIds);

  @Query(
      """
      SELECT count(m) FROM Match m JOIN m.players p
      WHERE p.userId = :userId AND m.status = bg.deuce.match.domain.MatchStatus.VOIDED
      """)
  long countVoidedOfPlayer(@Param("userId") Long userId);

  // Both players' rows are joined, so a match is found only when the two were on opposite sides of
  // it. A singles match has one player a side, so the pair gives one row per match.
  @Query(
      """
      SELECT new bg.deuce.match.domain.HeadToHeadCounts(
        count(CASE WHEN viewer.side = m.winnerSide THEN 1 END), count(m))
      FROM Match m JOIN m.players viewer JOIN m.players rival
      WHERE viewer.userId = :#{#rivals.viewerId()} AND rival.userId = :#{#rivals.rivalId()}
        AND m.format = bg.deuce.match.domain.MatchFormat.SINGLES
        AND m.status IN :statuses
      """)
  HeadToHeadCounts countBetween(
      @Param("rivals") Rivals rivals, @Param("statuses") Collection<MatchStatus> statuses);

  @Query(
      """
      SELECT m FROM Match m JOIN m.players viewer JOIN m.players rival
      WHERE viewer.userId = :#{#rivals.viewerId()} AND rival.userId = :#{#rivals.rivalId()}
        AND m.format = bg.deuce.match.domain.MatchFormat.SINGLES
        AND m.status IN :statuses
      ORDER BY m.playedAt DESC, m.id DESC
      """)
  List<Match> findLatestBetween(
      @Param("rivals") Rivals rivals,
      @Param("statuses") Collection<MatchStatus> statuses,
      Pageable limit);
}
