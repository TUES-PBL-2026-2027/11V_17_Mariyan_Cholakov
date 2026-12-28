package bg.deuce.group.service;

import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.group.domain.AlreadyMemberException;
import bg.deuce.group.domain.Group;
import bg.deuce.group.domain.GroupDeletedEvent;
import bg.deuce.group.domain.GroupDetails;
import bg.deuce.group.domain.GroupMember;
import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.domain.GroupPreview;
import bg.deuce.group.domain.GroupRole;
import bg.deuce.group.domain.GroupRules;
import bg.deuce.group.domain.GroupSummary;
import bg.deuce.group.domain.InviteCodeUnavailableException;
import bg.deuce.group.domain.Member;
import bg.deuce.group.domain.MemberNotFoundException;
import bg.deuce.group.domain.NewGroup;
import bg.deuce.group.domain.RoleChange;
import bg.deuce.group.repository.GroupMemberRepository;
import bg.deuce.group.repository.GroupRepository;
import java.time.Clock;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creating, joining and reading groups. */
@Service
public class GroupService {

  static final int MAX_CODE_ATTEMPTS = 5;

  private final GroupRepository groups;
  private final GroupMemberRepository members;
  private final InviteCodeGenerator codes;
  private final ApplicationEventPublisher events;
  private final Clock clock;

  public GroupService(
      GroupRepository groups,
      GroupMemberRepository members,
      InviteCodeGenerator codes,
      ApplicationEventPublisher events,
      Clock clock) {
    this.groups = groups;
    this.members = members;
    this.codes = codes;
    this.events = events;
    this.clock = clock;
  }

  /** The creator becomes ADMIN in the same transaction as the group. */
  @Transactional
  public GroupDetails create(Long userId, String name, String description) {
    Group group;
    try {
      var details = new NewGroup(name.strip(), blankToNull(description));
      group = groups.saveAndFlush(Group.create(details, freeInviteCode(), userId));
    } catch (DataIntegrityViolationException e) {
      // Another group took the same code between the free-code check and the insert.
      throw new InviteCodeUnavailableException();
    }
    members.save(GroupMember.of(group.getId(), userId, GroupRole.ADMIN));
    return GroupDetails.of(group, GroupRole.ADMIN, 1);
  }

  /** Whoever holds the code may join; this is the one way a non-member gets to see a group. */
  @Transactional
  public GroupDetails join(Long userId, String inviteCode) {
    Group group = groups.findByInviteCode(inviteCode).orElseThrow(GroupNotFoundException::new);
    if (members.existsByGroupIdAndUserId(group.getId(), userId)) {
      throw new AlreadyMemberException();
    }
    try {
      // Flushed now so a clash with a parallel join surfaces here and not at commit.
      members.saveAndFlush(GroupMember.of(group.getId(), userId, GroupRole.MEMBER));
    } catch (DataIntegrityViolationException e) {
      // Both requests saw "not a member yet"; the unique (group_id, user_id) let only one in.
      throw new AlreadyMemberException();
    }
    return GroupDetails.of(group, GroupRole.MEMBER, members.countByGroupId(group.getId()));
  }

  /** For anyone, signed in or not: the name and size of the group an invite code opens. */
  @Transactional(readOnly = true)
  public GroupPreview preview(String inviteCode) {
    GroupRules.requirePossibleInviteCode(inviteCode);
    return groups.findPreviewByInviteCode(inviteCode).orElseThrow(GroupNotFoundException::new);
  }

  @Transactional(readOnly = true)
  public GroupDetails get(Long userId, Long groupId) {
    GroupMember membership = requireMembership(groupId, userId);
    Group group = groups.findById(groupId).orElseThrow(GroupNotFoundException::new);
    return GroupDetails.of(group, membership.getRole(), members.countByGroupId(groupId));
  }

  @Transactional(readOnly = true)
  public List<Member> listMembers(Long userId, Long groupId) {
    requireMembership(groupId, userId);
    return members.findMembers(groupId);
  }

  @Transactional(readOnly = true)
  public boolean isMember(Long userId, Long groupId) {
    return members.existsByGroupIdAndUserId(groupId, userId);
  }

  @Transactional(readOnly = true)
  public boolean isAdmin(Long userId, Long groupId) {
    return members
        .findByGroupIdAndUserId(groupId, userId)
        .filter(member -> member.getRole() == GroupRole.ADMIN)
        .isPresent();
  }

  /**
   * As {@link #requireAdmin}, with the group locked until the transaction ends, so it cannot be
   * deleted while something is being added to it.
   */
  @Transactional
  public void lockAsAdmin(Long userId, Long groupId) {
    lockGroup(groupId);
    GroupRules.requireAdmin(requireMembership(groupId, userId));
  }

  /**
   * A non-member gets "not found", a plain member is refused. A deleted group has no members left,
   * so it reads as not found too.
   */
  @Transactional(readOnly = true)
  public void requireAdmin(Long userId, Long groupId) {
    GroupRules.requireAdmin(requireMembership(groupId, userId));
  }

  @Transactional(readOnly = true)
  public List<GroupSummary> listGroupsOf(Long userId) {
    return members.findGroupsOf(userId);
  }

  /** Only an admin of the group. Never leaves the group without an admin. */
  @Transactional
  public Member changeRole(Long callerId, Long groupId, RoleChange change) {
    lockGroup(groupId);
    GroupRules.requireAdmin(requireMembership(groupId, callerId));
    GroupMember target = requireTarget(groupId, change.targetId());
    GroupRules.checkRoleChange(
        target, change.newRole(), members.countByGroupIdAndRole(groupId, GroupRole.ADMIN));
    target.changeRole(change.newRole());
    members.flush();
    return members.findMember(groupId, change.targetId()).orElseThrow(MemberNotFoundException::new);
  }

  /**
   * Leaving (target is the caller) is open to every member; removing someone else is for admins.
   * Either way the last admin cannot go.
   */
  @Transactional
  public void removeMember(Long callerId, Long groupId, Long targetId) {
    lockGroup(groupId);
    GroupMember caller = requireMembership(groupId, callerId);
    // Checked before looking the target up, so a plain member cannot probe who is in the group.
    GroupRules.requireMayRemove(caller, targetId);
    GroupMember target = callerId.equals(targetId) ? caller : requireTarget(groupId, targetId);
    GroupRules.checkRemoval(target, members.countByGroupIdAndRole(groupId, GroupRole.ADMIN));
    members.delete(target);
    members.flush();
  }

  /** Only an admin. Every membership ends, and listeners deal with what belonged to the group. */
  @Transactional
  public void delete(Long callerId, Long groupId) {
    Group group = lockGroup(groupId);
    GroupRules.requireAdmin(requireMembership(groupId, callerId));
    group.delete(clock.instant());
    members.deleteByGroupId(groupId);
    events.publishEvent(new GroupDeletedEvent(groupId));
  }

  /** Only an admin. Removes the way back in for anyone who still has the old code. */
  @Transactional
  public GroupDetails replaceInviteCode(Long callerId, Long groupId) {
    Group group = lockGroup(groupId);
    GroupMember caller = requireMembership(groupId, callerId);
    GroupRules.requireAdmin(caller);
    group.replaceInviteCode(freeInviteCode());
    try {
      groups.saveAndFlush(group);
    } catch (DataIntegrityViolationException e) {
      throw new InviteCodeUnavailableException();
    }
    return GroupDetails.of(group, caller.getRole(), members.countByGroupId(groupId));
  }

  // The lock comes first: the admin count is read only after it, so it cannot be stale.
  private Group lockGroup(Long groupId) {
    return groups.findByIdForUpdate(groupId).orElseThrow(GroupNotFoundException::new);
  }

  private GroupMember requireTarget(Long groupId, Long targetId) {
    return members
        .findByGroupIdAndUserId(groupId, targetId)
        .orElseThrow(MemberNotFoundException::new);
  }

  // A non-member gets the same "not found" as for a missing group, so ids cannot be probed.
  private GroupMember requireMembership(Long groupId, Long userId) {
    return members.findByGroupIdAndUserId(groupId, userId).orElseThrow(GroupNotFoundException::new);
  }

  // Checked before saving, because a failed insert would abort the whole transaction in
  // PostgreSQL and the retry could not run in it. A code taken in the instant between this check
  // and the insert still ends in the unique index, which fails the request (see the exception).
  private String freeInviteCode() {
    for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      String code = codes.next();
      if (!groups.existsByInviteCode(code)) {
        return code;
      }
    }
    throw new InviteCodeUnavailableException();
  }

  private static String blankToNull(String text) {
    if (text == null || text.isBlank()) {
      return null;
    }
    return text.strip();
  }
}
