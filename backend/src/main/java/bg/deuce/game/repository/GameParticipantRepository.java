package bg.deuce.game.repository;

import bg.deuce.game.domain.GameParticipant;
import bg.deuce.game.domain.Player;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GameParticipantRepository extends JpaRepository<GameParticipant, Long> {

  Optional<GameParticipant> findByGamePostIdAndUserId(Long gamePostId, Long userId);

  long countByGamePostIdAndLeftAtIsNull(Long gamePostId);

  // Players still in the game, in the order they joined.
  @Query(
      """
      SELECT new bg.deuce.game.domain.Player(p.userId, u.displayName)
      FROM GameParticipant p JOIN User u ON u.id = p.userId
      WHERE p.gamePostId = :gameId AND p.leftAt IS NULL
      ORDER BY p.createdAt, p.id
      """)
  List<Player> findPlayers(@Param("gameId") Long gameId);
}
