package bg.deuce.group;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.common.InviteCodeGenerator;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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
    service = new GroupService(groups, members, codes);
    when(codes.next()).thenReturn(CODE);
    when(groups.saveAndFlush(any(Group.class))).thenAnswer(call -> call.getArgument(0));
  }

  @Test
  void create_validRequest_makesCreatorAdminAndTrimsText() {
    var details = service.create(USER_ID, new CreateGroupRequest("  Sunday Club ", "   "));

    assertThat(details.group().getName()).isEqualTo("Sunday Club");
    assertThat(details.group().getDescription()).isNull();
    assertThat(details.group().getInviteCode()).isEqualTo(CODE);
    assertThat(details.group().getCreatedBy()).isEqualTo(USER_ID);
    assertThat(details.myRole()).isEqualTo(GroupRole.ADMIN);
    assertThat(details.memberCount()).isEqualTo(1);
    var saved = ArgumentCaptor.forClass(GroupMember.class);
    verify(members).save(saved.capture());
    assertThat(saved.getValue().getUserId()).isEqualTo(USER_ID);
    assertThat(saved.getValue().getRole()).isEqualTo(GroupRole.ADMIN);
  }

  @Test
  void create_codeTakenOnce_retriesWithNextCode() {
    when(codes.next()).thenReturn("TAKEN00000", CODE);
    when(groups.existsByInviteCode("TAKEN00000")).thenReturn(true);

    var details = service.create(USER_ID, new CreateGroupRequest("Club", null));

    assertThat(details.group().getInviteCode()).isEqualTo(CODE);
    verify(codes, times(2)).next();
  }

  @Test
  void create_everyCodeTaken_failsAfterMaxAttemptsAndSavesNothing() {
    when(groups.existsByInviteCode(any())).thenReturn(true);

    assertThatThrownBy(() -> service.create(USER_ID, new CreateGroupRequest("Club", null)))
        .isInstanceOf(InviteCodeUnavailableException.class);
    verify(codes, times(GroupService.MAX_CODE_ATTEMPTS)).next();
    verify(groups, never()).saveAndFlush(any());
  }

  @Test
  void create_codeTakenInTheRaceWindow_failsWithInviteCodeUnavailable() {
    when(groups.saveAndFlush(any(Group.class))).thenThrow(new DataIntegrityViolationException("x"));

    assertThatThrownBy(() -> service.create(USER_ID, new CreateGroupRequest("Club", null)))
        .isInstanceOf(InviteCodeUnavailableException.class);
    verify(members, never()).save(any());
  }

  @Test
  void join_validCode_addsMember() {
    var group = Group.create("Club", null, CODE, OTHER_USER_ID);
    when(groups.findByInviteCode(CODE)).thenReturn(Optional.of(group));
    when(members.countByGroupId(any())).thenReturn(2L);

    var details = service.join(USER_ID, CODE);

    assertThat(details.myRole()).isEqualTo(GroupRole.MEMBER);
    assertThat(details.memberCount()).isEqualTo(2);
    var saved = ArgumentCaptor.forClass(GroupMember.class);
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
    var group = Group.create("Club", null, CODE, OTHER_USER_ID);
    when(groups.findByInviteCode(CODE)).thenReturn(Optional.of(group));
    when(members.existsByGroupIdAndUserId(group.getId(), USER_ID)).thenReturn(true);

    assertThatThrownBy(() -> service.join(USER_ID, CODE))
        .isInstanceOf(AlreadyMemberException.class);
    verify(members, never()).saveAndFlush(any());
  }

  @Test
  void join_parallelJoinWinsTheRace_throwsAlreadyMember() {
    var group = Group.create("Club", null, CODE, OTHER_USER_ID);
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
    var shown = new MemberResponse(OTHER_USER_ID, "Maria", GroupRole.ADMIN, null);
    when(members.findMember(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.of(shown));

    var result = service.changeRole(USER_ID, GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN);

    assertThat(target.getRole()).isEqualTo(GroupRole.ADMIN);
    assertThat(result).isSameAs(shown);
    verify(groups).findByIdForUpdate(GROUP_ID);
  }

  @Test
  void changeRole_plainMember_throwsNotGroupAdmin() {
    givenGroupWithCaller(GroupRole.MEMBER);

    assertThatThrownBy(() -> service.changeRole(USER_ID, GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN))
        .isInstanceOf(NotGroupAdminException.class);
  }

  @Test
  void changeRole_callerNotInGroup_throwsGroupNotFound() {
    when(groups.findByIdForUpdate(GROUP_ID))
        .thenReturn(Optional.of(Group.create("Club", null, CODE, USER_ID)));
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.changeRole(USER_ID, GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN))
        .isInstanceOf(GroupNotFoundException.class);
  }

  @Test
  void changeRole_unknownGroup_throwsGroupNotFound() {
    when(groups.findByIdForUpdate(GROUP_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.changeRole(USER_ID, GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN))
        .isInstanceOf(GroupNotFoundException.class);
  }

  @Test
  void changeRole_unknownTarget_throwsMemberNotFound() {
    givenGroupWithCaller(GroupRole.ADMIN);
    when(members.findByGroupIdAndUserId(GROUP_ID, OTHER_USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.changeRole(USER_ID, GROUP_ID, OTHER_USER_ID, GroupRole.ADMIN))
        .isInstanceOf(MemberNotFoundException.class);
  }

  @Test
  void changeRole_soleAdminDemotesSelf_throwsLastAdminAndKeepsRole() {
    var caller = givenGroupWithCaller(GroupRole.ADMIN);
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(1L);

    assertThatThrownBy(() -> service.changeRole(USER_ID, GROUP_ID, USER_ID, GroupRole.MEMBER))
        .isInstanceOf(LastAdminException.class);
    assertThat(caller.getRole()).isEqualTo(GroupRole.ADMIN);
  }

  @Test
  void changeRole_adminDemotesSelfWithAnotherAdmin_isAllowed() {
    var caller = givenGroupWithCaller(GroupRole.ADMIN);
    when(members.countByGroupIdAndRole(GROUP_ID, GroupRole.ADMIN)).thenReturn(2L);
    when(members.findMember(GROUP_ID, USER_ID))
        .thenReturn(Optional.of(new MemberResponse(USER_ID, "Ivan", GroupRole.MEMBER, null)));

    service.changeRole(USER_ID, GROUP_ID, USER_ID, GroupRole.MEMBER);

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
    var caller = givenGroupWithCaller(GroupRole.MEMBER);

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
        .thenReturn(Optional.of(Group.create("Club", null, CODE, USER_ID)));
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.removeMember(USER_ID, GROUP_ID, OTHER_USER_ID))
        .isInstanceOf(GroupNotFoundException.class);
  }

  private GroupMember givenGroupWithCaller(GroupRole role) {
    when(groups.findByIdForUpdate(GROUP_ID))
        .thenReturn(Optional.of(Group.create("Club", null, CODE, USER_ID)));
    var caller = GroupMember.of(GROUP_ID, USER_ID, role);
    when(members.findByGroupIdAndUserId(GROUP_ID, USER_ID)).thenReturn(Optional.of(caller));
    return caller;
  }
}
