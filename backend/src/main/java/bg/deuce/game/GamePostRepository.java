package bg.deuce.game;

import org.springframework.data.jpa.repository.JpaRepository;

public interface GamePostRepository extends JpaRepository<GamePost, Long> {

  boolean existsByShareCode(String shareCode);
}
