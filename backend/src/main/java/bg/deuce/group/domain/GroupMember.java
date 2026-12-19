package bg.deuce.group.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/** One user's membership of one group. The join time is the row's {@code createdAt}. */
@Entity
@Table(name = "group_members")
public class GroupMember extends BaseEntity {

  @Column(name = "group_id", nullable = false, updatable = false)
  private Long groupId;

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private GroupRole role;

  protected GroupMember() {
    // Required by JPA.
  }

  public static GroupMember of(Long groupId, Long userId, GroupRole role) {
    var member = new GroupMember();
    member.groupId = groupId;
    member.userId = userId;
    member.role = role;
    return member;
  }

  /** Whether the change is allowed is decided by {@link GroupRules}, not here. */
  public void changeRole(GroupRole newRole) {
    this.role = newRole;
  }

  public Long getGroupId() {
    return groupId;
  }

  public Long getUserId() {
    return userId;
  }

  public GroupRole getRole() {
    return role;
  }
}
