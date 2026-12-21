package bg.deuce.group.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.group.domain.AlreadyMemberException;
import bg.deuce.group.domain.Group;
import bg.deuce.group.domain.GroupDetails;
import bg.deuce.group.domain.GroupMember;
import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.domain.GroupRole;
import bg.deuce.group.domain.InviteCodeUnavailableException;
import bg.deuce.group.domain.LastAdminException;
import bg.deuce.group.domain.Member;
import bg.deuce.group.domain.MemberNotFoundException;
import bg.deuce.group.domain.NewGroup;
import bg.deuce.group.domain.NotGroupAdminException;
import bg.deuce.group.domain.RoleChange;
import bg.deuce.group.repository.GroupMemberRepository;
import bg.deuce.group.repository.GroupRepository;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;

class GroupServiceTest {

  private static final Long USER_ID = 7L;
  private static final Long OTHER_USER_ID = 8L;
  private static final Long GROUP_ID = 3L;
  private static final String CODE = "ABCDEFGHJK";

  private final GroupRepository groups = mock(GroupRepository.class);
  private final GroupMemberRepository members = mock(GroupMemberRepository.class);
  private final InviteCodeGenerator codes = mock(InviteCodeGenerator.class);
  private GroupService service;

  @BeforeEach
  void setUp() {
    service =
        new GroupService(
            groups, members, codes, mock(ApplicationEventPublisher.class), Clock.systemUTC());
    when(codes.next()).thenReturn(CODE);
    when(groups.saveAndFlush(any(Group.class))).thenAnswer(call -> call.getArgument(0));
  }

  @Test
  void create_validRequest_makesCreatorAdminAndTrimsText() {
    GroupDetails details = service.create(USER_ID, "  Sunday Club ", "   ");

    assertThat(details.name()).isEqualTo("Sunday Club");
    assertThat(details.description()).isNull();
    assertThat(details.inviteCode()).isEqualTo(CODE);
    verify(groups).saveAndFlush(argThat(g -> g.getCreatedBy().equals(USER_ID)));
    assertThat(details.myRole()).isEqualTo(GroupRole.ADMIN);
    assertThat(details.memberCount()).isEqualTo(1);
    ArgumentCaptor<GroupMember> saved = ArgumentCaptor.forClass(GroupMember.class);
    verify(members).save(saved.capture());
    assertThat(saved.getValue().getUserId()).isEqualTo(USER_ID);
    assertThat(saved.getValue().getRole()).isEqualTo(GroupRole.ADMIN);
  }

  @Test
  void create_codeTakenOnce_retriesWithNextCode() {
    when(codes.next()).thenReturn("TAKEN00000", CODE);
    when(groups.existsByInviteCode("TAKEN00000")).thenReturn(true);

    GroupDetails details = service.create(USER_ID, "Club", null);

    assertThat(details.inviteCode()).isEqualTo(CODE);
    verify(codes, times(2)).next();
  }

  @Test
  void create_everyCodeTaken_failsAfterMaxAttemptsAndSavesNothing() {
    when(groups.existsByInviteCode(any())).thenReturn(true);

    assertThatThrownBy(() -> service.create(USER_ID, "Club", null))
        .isInstanceOf(InviteCodeUnavailableException.class);
    verify(codes, times(GroupService.MAX_CODE_ATTEMPTS)).next();
    verify(groups, never()).saveAndFlush(any());
  }

  @Test
  void create_codeTakenInTheRaceWindow_failsWithInviteCodeUnavailable() {
    when(groups.saveAndFlush(any(Group.class))).thenThrow(new DataIntegrityViolationException("x"));

    assertThatThrownBy(() -> service.create(USER_ID, "Club", null))
        .isInstanceOf(InviteCodeUnavailableException.class);
    verify(members, never()).save(any());
  }

  @Test
  void join_validCode_addsMember() {
    var group = Group.create(new NewGroup("Club", null), CODE, OTHER_USER_ID);
    when(groups.findByInviteCode(CODE)).thenReturn(Optional.of(group));
    when(members.countByGroupId(any())).thenReturn(2L);

    GroupDetails details = service.join(USER_ID, CODE);

    assertThat(details.myRole()).isEqualTo(GroupRole.MEMBER);
    assertThat(details.memberCount()).isEqualTo(2);
    ArgumentCaptor<GroupMember> saved = ArgumentCaptor.forClass(GroupMember.class);
    verify(members).saveAndFlush(saved.capture());
    assertThat(saved.getValue().getUserId()).isEqualTo(USER_ID);
    assertThat(saved.getValue().getRole()).isEqualTo(GroupRole.MEMBER);
  }

  @Test
  void join_unknownCode_throwsGroupNotFound() {
    when(groups.findByInviteCode("nope")).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.join(USER_ID, "nope"))
        .isInstanceOf(GroupNotFoundException.class);
    verify(members, never()).saveAndFlush(any());
  }

  @Test
  void join_alreadyMember_throwsAlreadyMemberAndSavesNothing() {
    var group = Group.create(new NewGroup("Club", null), CODE, OTHER_USER_ID);
    when(groups.findByInviteCode(CODE)).thenReturn(Optional.of(group));
    when(members.existsByGroupIdAndUserId(group.getId(), USER_ID)).thenReturn(true);

    assertThatThrownBy(() -> service.join(USER_ID, CODE))
        .isInstanceOf(AlreadyMemberException.class);
    verify(members, never()).saveAndFlush(any());
  }

  @Test
  void join_parallelJoinWinsTheRace_throwsAlreadyMember() {
    var group = Group.create(new NewGroup("Club", null), CODE, OTHER_USER_ID);
    when(groups.findByInviteCode(CODE)).thenReturn(Optional.of(group));
    when(members.saveAndFlush(any(GroupMember.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate"));

    assertThatThrownBy(() -> service.join(USER_ID, CODE))
        .isInstanceOf(AlreadyMemberException.class);
  }

  @Test
  void get_nonMember_throwsGroupNotFound() {
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.get(USER_ID, GROUP_ID))
        .isInstanceOf(GroupNotFoundException.class);
    verify(groups, never()).findById(any());
  }

  @Test
  void listMembers_nonMember_throwsGroupNotFound() {
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.listMembers(USER_ID, GROUP_ID))
        .isInstanceOf(GroupNotFoundException.class);
    verify(members, never()).findMembers(any());
  }

  @Test
  void changeRole_adminPromotesMember_updatesRoleAfterTakingTheLock() {
    var target = GroupMember.of(GROUP_ID, OTHER_USER_ID, GroupRole.MEMBER);
    givenGroupWithCaller(GroupRole.ADMIN);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.of(target));
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(1L);
    var shown = new Member(OTHER_USER_ID, "Maria", GroupRole.ADMIN, null);
    when(members.findMember(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.of(shown));

    Member result =
        service.changeRole(USER_ID, GROUP_ID, new RoleChange(OTHER_USER_ID, GroupRole.ADMIN));

    assertThat(target.getRole()).isEqualTo(GroupRole.ADMIN);
    assertThat(result).isSameAs(shown);
    verify(groups).findByIdForUpdate(GROUP_ID);
  }

  @Test
  void changeRole_plainMember_throwsNotGroupAdmin() {
    givenGroupWithCaller(GroupRole.MEMBER);

    assertThatThrownBy(() ->
            service.changeRole(USER_ID, GROUP_ID, new RoleChange(OTHER_USER_ID, GroupRole.ADMIN)))
        .isInstanceOf(NotGroupAdminException.class);
  }

  @Test
  void changeRole_callerNotInGroup_throwsGroupNotFound() {
    when(groups.findByIdForUpdate(GROUP_ID))
        .thenReturn(Optional.of(Group.create(new NewGroup("Club", null), CODE, USER_ID)));
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() ->
            service.changeRole(USER_ID, GROUP_ID, new RoleChange(OTHER_USER_ID, GroupRole.ADMIN)))
        .isInstanceOf(GroupNotFoundException.class);
  }

  @Test
  void changeRole_unknownGroup_throwsGroupNotFound() {
    when(groups.findByIdForUpdate(GROUP_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() ->
            service.changeRole(USER_ID, GROUP_ID, new RoleChange(OTHER_USER_ID, GroupRole.ADMIN)))
        .isInstanceOf(GroupNotFoundException.class);
  }

  @Test
  void changeRole_unknownTarget_throwsMemberNotFound() {
    givenGroupWithCaller(GroupRole.ADMIN);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() ->
            service.changeRole(USER_ID, GROUP_ID, new RoleChange(OTHER_USER_ID, GroupRole.ADMIN)))
        .isInstanceOf(MemberNotFoundException.class);
  }

  @Test
  void changeRole_soleAdminDemotesSelf_throwsLastAdminAndKeepsRole() {
    GroupMember caller = givenGroupWithCaller(GroupRole.ADMIN);
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(1L);

    assertThatThrownBy(
            () -> service.changeRole(USER_ID, GROUP_ID, new RoleChange(USER_ID, GroupRole.MEMBER)))
        .isInstanceOf(LastAdminException.class);
    assertThat(caller.getRole()).isEqualTo(GroupRole.ADMIN);
  }

  @Test
  void changeRole_adminDemotesSelfWithAnotherAdmin_isAllowed() {
    GroupMember caller = givenGroupWithCaller(GroupRole.ADMIN);
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(2L);
    when(members.findMember(GROUP_ID, USER_ID))
        .thenReturn(Optional.of(new Member(USER_ID, "Ivan", GroupRole.MEMBER, null)));

    service.changeRole(USER_ID, GROUP_ID, new RoleChange(USER_ID, GroupRole.MEMBER));

    assertThat(caller.getRole()).isEqualTo(GroupRole.MEMBER);
  }

  @Test
  void removeMember_adminRemovesMember_deletesTargetAfterTakingTheLock() {
    givenGroupWithCaller(GroupRole.ADMIN);
    var target = GroupMember.of(GROUP_ID, OTHER_USER_ID, GroupRole.MEMBER);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.of(target));
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(1L);

    service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID);

    verify(groups).findByIdForUpdate(GROUP_ID);
    verify(members).delete(target);
  }

  @Test
  void removeMember_plainMemberRemovesSomeoneElse_throwsNotGroupAdmin() {
    givenGroupWithCaller(GroupRole.MEMBER);

    assertThatThrownBy(() -> service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID))
        .isInstanceOf(NotGroupAdminException.class);
    verify(members, never()).delete(any());
  }

  @Test
  void removeMember_memberLeaves_deletesOwnMembership() {
    GroupMember caller = givenGroupWithCaller(GroupRole.MEMBER);

    service.removeMember(USER_ID, GROUP_ID, USER_ID);

    verify(members).delete(caller);
  }

  @Test
  void removeMember_soleAdminLeaves_throwsLastAdmin() {
    givenGroupWithCaller(GroupRole.ADMIN);
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(1L);

    assertThatThrownBy(() -> service.removeMember(USER_ID, GROUP_ID, USER_ID))
        .isInstanceOf(LastAdminException.class);
    verify(members, never()).delete(any());
  }

  @Test
  void removeMember_adminRemovesOtherAdminWhileTwoExist_isAllowed() {
    givenGroupWithCaller(GroupRole.ADMIN);
    var target = GroupMember.of(GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.of(target));
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(2L);

    service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID);

    verify(members).delete(target);
  }

  @Test
  void removeMember_unknownTarget_throwsMemberNotFound() {
    givenGroupWithCaller(GroupRole.ADMIN);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID))
        .isInstanceOf(MemberNotFoundException.class);
  }

  @Test
  void removeMember_callerNotInGroup_throwsGroupNotFound() {
    when(groups.findByIdForUpdate(GROUP_ID))
        .thenReturn(Optional.of(Group.create(new NewGroup("Club", null), CODE, USER_ID)));
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID))
        .isInstanceOf(GroupNotFoundException.class);
  }

  private GroupMember givenGroupWithCaller(GroupRole role) {
    when(groups.findByIdForUpdate(GROUP_ID))
        .thenReturn(Optional.of(Group.create(new NewGroup("Club", null), CODE, USER_ID)));
    var caller = GroupMember.of(GROUP_ID, USER_ID, role);
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.of(caller));
    return caller;
  }
}
