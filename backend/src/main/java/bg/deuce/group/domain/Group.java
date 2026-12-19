package bg.deuce.group.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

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

  @Column(name = "invite_code", nullable = false, updatable = false)
  private String inviteCode;

  // A plain id, so the group package does not need the user entity for this.
  @Column(name = "created_by", nullable = false, updatable = false)
  private Long createdBy;

  protected Group() {
    // Required by JPA.
  }

  public static Group create(String name, String description, String inviteCode, Long createdBy) {
    var group = new Group();
    group.name = name;
    group.description = description;
    group.inviteCode = inviteCode;
    group.createdBy = createdBy;
    return group;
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
