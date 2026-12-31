package bg.deuce.game.repository;

import bg.deuce.game.domain.FeedPlayerRow;
import bg.deuce.game.domain.GameParticipant;
import bg.deuce.game.domain.GamePlayerRow;
import bg.deuce.game.domain.Player;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GameParticipantRepository extends JpaRepository<GameParticipant, Long> {

  Optional<GameParticipant> findByGamePostIdAndUserId(Long gamePostId, Long userId);

  long countByGamePostIdAndLeftAtIsNull(Long gamePostId);

  // Who else is still in the game, in the order they joined.
  @Query(
      """
      SELECT p.userId FROM GameParticipant p
      WHERE p.gamePostId = :gameId AND p.userId <> :userId AND p.leftAt IS NULL
      ORDER BY p.createdAt, p.id
      """)
  List<Long> findOtherPlayerIds(@Param("gameId") Long gameId, @Param("userId") Long userId);

  // Players still in the game, in the order they joined, with their level and rating in the
  // same query. The profile and the rating are LEFT JOINs: a player without either row must
  // stay in the list. Without a rating row a player is provisional too.
  @Query(
      """
      SELECT new bg.deuce.game.domain.Player(p.userId, u.displayName, pr.ntrp, r.rating,
        CASE WHEN r.ratedMatches >= bg.deuce.rating.domain.Rating.PROVISIONAL_MATCHES
             THEN false ELSE true END)
      FROM GameParticipant p
        JOIN User u ON u.id = p.userId
        LEFT JOIN PlayerProfile pr ON pr.userId = p.userId
        LEFT JOIN Rating r ON r.userId = p.userId
      WHERE p.gamePostId = :gameId AND p.leftAt IS NULL
      ORDER BY p.createdAt, p.id
      """)
  List<Player> findPlayers(@Param("gameId") Long gameId);

  // The players still in each of the games, with their names, in one query for a page of games.
  @Query(
      """
      SELECT new bg.deuce.game.domain.GamePlayerRow(p.gamePostId, p.userId, u.displayName)
      FROM GameParticipant p JOIN User u ON u.id = p.userId
      WHERE p.gamePostId IN :gameIds AND p.leftAt IS NULL
      ORDER BY p.createdAt, p.id
      """)
  List<GamePlayerRow> findPlayersOfGames(@Param("gameIds") Collection<Long> gameIds);

  // As findPlayersOfGames, with each player's level. A player without a profile stays in the list.
  @Query(
      """
      SELECT new bg.deuce.game.domain.FeedPlayerRow(p.gamePostId, p.userId, u.displayName, pr.ntrp)
      FROM GameParticipant p
        JOIN User u ON u.id = p.userId
        LEFT JOIN PlayerProfile pr ON pr.userId = p.userId
      WHERE p.gamePostId IN :gameIds AND p.leftAt IS NULL
      ORDER BY p.createdAt, p.id
      """)
  List<FeedPlayerRow> findFeedPlayers(@Param("gameIds") Collection<Long> gameIds);

  // Held until the transaction ends. Without it, two requests from the same player could both find
  // the time free and put them in two games at once.
  @Query(nativeQuery = true, value = "SELECT 1 FROM pg_advisory_xact_lock(:userId)")
  Integer lockPlayer(@Param("userId") Long userId);

  // Games that only touch, one ending as the other starts, do not overlap.
  @Query(
      """
      SELECT count(p) > 0
      FROM GameParticipant p JOIN GamePost g ON g.id = p.gamePostId
      WHERE p.userId = :userId AND p.leftAt IS NULL
        AND g.status <> bg.deuce.game.domain.GameStatus.CANCELLED
        AND g.startsAt < :endsAt AND g.endsAt > :startsAt
      """)
  boolean isBusy(
      @Param("userId") Long userId,
      @Param("startsAt") Instant startsAt,
      @Param("endsAt") Instant endsAt);
}
