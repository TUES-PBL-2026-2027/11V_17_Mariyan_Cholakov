package bg.deuce.notification.repository;

import bg.deuce.notification.domain.Notification;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

  // The id breaks the tie between rows saved in one transaction, which share a created time.
  Slice<Notification> findByUserIdOrderByCreatedAtDescIdDesc(Long userId, Pageable pageable);

  // One query for the owner check and the load: someone else's id is simply not found.
  Optional<Notification> findByIdAndUserId(Long id, Long userId);

  // Backed by the partial index notifications_unread_idx.
  long countByUserIdAndReadAtIsNull(Long userId);

  // One UPDATE for the whole list. Rows already read are left out, so their first read time stays.
  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query("UPDATE Notification n SET n.readAt = :now WHERE n.userId = :userId AND n.readAt IS NULL")
  int markAllRead(@Param("userId") Long userId, @Param("now") Instant now);
}
