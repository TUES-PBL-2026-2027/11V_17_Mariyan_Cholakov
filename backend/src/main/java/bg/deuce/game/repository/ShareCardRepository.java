package bg.deuce.game.repository;

import bg.deuce.game.domain.GamePost;
import bg.deuce.game.domain.ShareCardRow;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Selects only what the share card shows, so nothing private is even loaded. */
public interface ShareCardRepository extends Repository<GamePost, Long> {

  @Query(
      """
      SELECT new bg.deuce.game.domain.ShareCardRow(g.startsAt, g.endsAt, c.name, g.format,
        g.levelMin, g.levelMax, g.status,
        (SELECT count(p) FROM GameParticipant p WHERE p.gamePostId = g.id AND p.leftAt IS NULL))
      FROM GamePost g JOIN Club c ON c.id = g.clubId
      WHERE g.shareCode = :shareCode
      """)
  Optional<ShareCardRow> findByShareCode(@Param("shareCode") String shareCode);
}
