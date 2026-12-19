package bg.deuce.group.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class GroupRulesTest {

  private static final Long GROUP_ID = 1L;
  private static final Long ADMIN_ID = 10L;
  private static final Long OTHER_ADMIN_ID = 11L;
  private static final Long MEMBER_ID = 20L;

  private final GroupMember admin = GroupMember.of(GROUP_ID, ADMIN_ID, GroupRole.ADMIN);
  private final GroupMember otherAdmin = GroupMember.of(GROUP_ID, OTHER_ADMIN_ID, GroupRole.ADMIN);
  private final GroupMember member = GroupMember.of(GROUP_ID, MEMBER_ID, GroupRole.MEMBER);

  @Test
  void requireAdmin_admin_isAllowed() {
    assertThatCode(() -> GroupRules.requireAdmin(admin)).doesNotThrowAnyException();
  }

  @Test
  void requireAdmin_plainMember_throwsNotGroupAdmin() {
    assertThatThrownBy(() -> GroupRules.requireAdmin(member))
        .isInstanceOf(NotGroupAdminException.class);
  }

  @Test
  void requireMayRemove_memberLeavingThemselves_isAllowed() {
    assertThatCode(() -> GroupRules.requireMayRemove(member, MEMBER_ID)).doesNotThrowAnyException();
  }

  @Test
  void requireMayRemove_memberRemovingSomeoneElse_throwsNotGroupAdmin() {
    assertThatThrownBy(() -> GroupRules.requireMayRemove(member, ADMIN_ID))
        .isInstanceOf(NotGroupAdminException.class);
  }

  @Test
  void requireMayRemove_adminRemovingSomeoneElse_isAllowed() {
    assertThatCode(() -> GroupRules.requireMayRemove(admin, MEMBER_ID)).doesNotThrowAnyException();
  }

  @Test
  void checkRoleChange_promoteMember_isAllowed() {
    assertThatCode(() -> GroupRules.checkRoleChange(member, GroupRole.ADMIN, 1))
        .doesNotThrowAnyException();
  }

  @Test
  void checkRoleChange_demoteOneOfTwoAdmins_isAllowed() {
    assertThatCode(() -> GroupRules.checkRoleChange(admin, GroupRole.MEMBER, 2))
        .doesNotThrowAnyException();
  }

  @Test
  void checkRoleChange_demoteTheOnlyAdmin_throwsLastAdmin() {
    assertThatThrownBy(() -> GroupRules.checkRoleChange(admin, GroupRole.MEMBER, 1))
        .isInstanceOf(LastAdminException.class);
  }

  @Test
  void checkRoleChange_sameRoleForOnlyAdmin_isAllowed() {
    assertThatCode(() -> GroupRules.checkRoleChange(admin, GroupRole.ADMIN, 1))
        .doesNotThrowAnyException();
  }

  @Test
  void checkRoleChange_memberStaysMember_isAllowed() {
    assertThatCode(() -> GroupRules.checkRoleChange(member, GroupRole.MEMBER, 1))
        .doesNotThrowAnyException();
  }

  @Test
  void checkRemoval_member_isAllowed() {
    assertThatCode(() -> GroupRules.checkRemoval(member, 1)).doesNotThrowAnyException();
  }

  @Test
  void checkRemoval_oneOfTwoAdmins_isAllowed() {
    assertThatCode(() -> GroupRules.checkRemoval(otherAdmin, 2)).doesNotThrowAnyException();
  }

  @Test
  void checkRemoval_theOnlyAdmin_throwsLastAdmin() {
    assertThatThrownBy(() -> GroupRules.checkRemoval(admin, 1))
        .isInstanceOf(LastAdminException.class);
  }
}
