package bg.deuce.group.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

/** A group of friends who play together, joined through an invite code. */
// GROUP is a reserved word in JPQL, so the entity gets another query name; the class and the
// table keep the natural names.
@Entity(name = "PlayerGroup")
@Table(name = "groups")
public class Group extends BaseEntity {

  // Same limits as the column sizes.
  public static final int NAME_MAX_LENGTH = 80;
  public static final int DESCRIPTION_MAX_LENGTH = 300;

  @Column(nullable = false)
  private String name;

  private String description;

  @Column(name = "invite_code", nullable = false)
  private String inviteCode;

  // A plain id, so the group package does not need the user entity for this.
  @Column(name = "created_by", nullable = false, updatable = false)
  private Long createdBy;

  // Null while the group exists.
  @Column(name = "deleted_at")
  private Instant deletedAt;

  protected Group() {
    // Required by JPA.
  }

  public static Group create(NewGroup details, String inviteCode, Long createdBy) {
    var group = new Group();
    group.name = details.name();
    group.description = details.description();
    group.inviteCode = inviteCode;
    group.createdBy = createdBy;
    return group;
  }

  /** The old invite link stops working at once. */
  public void replaceInviteCode(String newCode) {
    this.inviteCode = newCode;
  }

  public void delete(Instant now) {
    this.deletedAt = now;
  }

  public String getName() {
    return name;
  }

  public String getDescription() {
    return description;
  }

  public String getInviteCode() {
    return inviteCode;
  }

  public Long getCreatedBy() {
    return createdBy;
  }
}
