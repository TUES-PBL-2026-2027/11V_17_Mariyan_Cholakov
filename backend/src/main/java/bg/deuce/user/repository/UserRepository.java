package bg.deuce.user.repository;

import bg.deuce.user.domain.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

  // JDBC sends the email as plain text, which Postgres compares case-sensitively. The explicit
  // cast keeps the comparison on citext, so the lookup ignores letter case like the column does.
  @Query(value = "SELECT * FROM users WHERE email = CAST(:email AS citext)", nativeQuery = true)
  Optional<User> findByEmail(@Param("email") String email);

  Optional<User> findByGoogleSubject(String googleSubject);

  @Query("SELECT u.tokenVersion FROM User u WHERE u.id = :id")
  Optional<Integer> findTokenVersion(@Param("id") Long id);

  @Query(
      value = "SELECT EXISTS (SELECT 1 FROM users WHERE email = CAST(:email AS citext))",
      nativeQuery = true)
  boolean existsByEmail(@Param("email") String email);
}
