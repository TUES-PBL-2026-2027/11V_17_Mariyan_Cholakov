package bg.deuce.group;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupRepository extends JpaRepository<Group, Long> {

  Optional<Group> findByInviteCode(String inviteCode);

  boolean existsByInviteCode(String inviteCode);
}
