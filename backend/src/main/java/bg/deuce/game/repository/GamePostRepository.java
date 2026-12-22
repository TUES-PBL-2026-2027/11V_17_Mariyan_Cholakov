package bg.deuce.game.repository;

import bg.deuce.game.domain.FeedRow;
import bg.deuce.game.domain.FeedSearch;
import bg.deuce.game.domain.GamePost;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GamePostRepository extends JpaRepository<GamePost, Long> {

  // Locks the game row until the transaction ends. Joining, leaving and cancelling take it first,
  // so two players after the last place run one after the other and the second sees it taken.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT g FROM GamePost g WHERE g.id = :id")
  Optional<GamePost> findByIdForUpdate(@Param("id") Long id);

  boolean existsByShareCode(String shareCode);

  Optional<GamePost> findByShareCode(String shareCode);

  // The open games within reach of the district's centre that the user may see. One query returns
  // everything a page shows. The status is written out, not passed in, so that the partial index on
  // open games can be used. Games whose author's reliability is below the filter are left out.
  @Query(
      nativeQuery = true,
      value =
          """
          SELECT g.id AS "id", c.id AS "clubId", c.name AS "clubName", g.format AS "format",
                 g.starts_at AS "startsAt", g.ends_at AS "endsAt",
                 g.level_min AS "levelMin", g.level_max AS "levelMax",
                 g.group_id AS "groupId", g.court_booked AS "courtBooked",
                 (SELECT count(*) FROM game_participants p
                   WHERE p.game_post_id = g.id AND p.left_at IS NULL) AS "players",
                 EXISTS (SELECT 1 FROM game_participants me
                          WHERE me.game_post_id = g.id AND me.left_at IS NULL
                            AND me.user_id = :#{#search.userId()}) AS "joined",
                 ST_Distance(c.location, d.centre) AS "distanceMeters"
          FROM game_posts g
          JOIN clubs c ON c.id = g.club_id
          JOIN districts d ON d.id = :#{#search.districtId()}
          JOIN player_profiles ap ON ap.user_id = g.author_id
          WHERE g.status = 'OPEN'
            AND g.starts_at > :#{#search.now()}
            AND g.starts_at >= :#{#search.filter().from()}
            AND g.starts_at <= :#{#search.filter().to()}
            AND g.level_min <= :#{#search.filter().levelMax()}
            AND g.level_max >= :#{#search.filter().levelMin()}
            AND ap.reliability >= :#{#search.filter().minReliability()}
            AND ST_DWithin(c.location, d.centre, :#{#search.radiusMeters()})
            AND (g.group_id IS NULL
                 OR EXISTS (SELECT 1 FROM group_members m
                             WHERE m.group_id = g.group_id AND m.user_id = :#{#search.userId()}))
            AND (:#{#search.groupIdOrAny()} = 0 OR g.group_id = :#{#search.groupIdOrAny()})
          ORDER BY g.starts_at, g.id
          LIMIT :#{#search.limit()} OFFSET :#{#search.offset()}
          """)
  List<FeedRow> findFeed(@Param("search") FeedSearch search);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT g FROM GamePost g WHERE g.groupId = :groupId AND g.startsAt > :now")
  List<GamePost> findUpcomingOfGroup(@Param("groupId") Long groupId, @Param("now") Instant now);
}
