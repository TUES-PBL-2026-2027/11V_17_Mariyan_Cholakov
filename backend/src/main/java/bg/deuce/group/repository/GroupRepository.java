package bg.deuce.group.repository;

import bg.deuce.group.domain.Group;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GroupRepository extends JpaRepository<Group, Long> {

  // Locked, so a join cannot slip in while the group is being deleted or the code replaced.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT g FROM PlayerGroup g WHERE g.inviteCode = :code AND g.deletedAt IS NULL")
  Optional<Group> findByInviteCode(@Param("code") String inviteCode);

  // Locks the group row until the transaction ends. Role changes and removals take it first, so
  // two admins acting at the same moment run one after the other and each sees the other's result
  // when counting admins.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT g FROM PlayerGroup g WHERE g.id = :id")
  Optional<Group> findByIdForUpdate(@Param("id") Long id);

  // A shared lock: deleting the group waits for whoever holds it, and the other way round.
  @Lock(LockModeType.PESSIMISTIC_READ)
  @Query("SELECT g FROM PlayerGroup g WHERE g.id = :id AND g.deletedAt IS NULL")
  Optional<Group> findActiveForShare(@Param("id") Long id);

  boolean existsByInviteCode(String inviteCode);
}
