package bg.deuce.group.domain;

import bg.deuce.common.CodeFormat;

/** Who may change a group's members, and the rule that a group always keeps an admin. */
public final class GroupRules {

  private GroupRules() {}

  /** A code that cannot exist is the same "not found" as one nobody holds. */
  public static void requirePossibleInviteCode(String inviteCode) {
    if (!CodeFormat.isPossible(inviteCode)) {
      throw new GroupNotFoundException();
    }
  }

  public static void requireAdmin(GroupMember caller) {
    if (caller.getRole() != GroupRole.ADMIN) {
      throw new NotGroupAdminException();
    }
  }

  /** Leaving is open to everyone; removing someone else is for admins. */
  public static void requireMayRemove(GroupMember caller, Long targetUserId) {
    if (!caller.getUserId().equals(targetUserId)) {
      requireAdmin(caller);
    }
  }

  /** Only demoting an admin can empty the admin seats; any other change is always fine. */
  public static void checkRoleChange(GroupMember target, GroupRole newRole, long adminCount) {
    if (newRole != GroupRole.ADMIN) {
      requireAnotherAdmin(target, adminCount);
    }
  }

  public static void checkRemoval(GroupMember target, long adminCount) {
    requireAnotherAdmin(target, adminCount);
  }

  // adminCount includes the target. If the target is an admin and the only one, the group would
  // be left without one.
  private static void requireAnotherAdmin(GroupMember target, long adminCount) {
    if (target.getRole() == GroupRole.ADMIN && adminCount <= 1) {
      throw new LastAdminException();
    }
  }
}
