package bg.deuce.group.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class PossibleInviteCodeTest {

  @Test
  void requirePossibleInviteCode_withNulCharacter_isNotFound() {
    assertThatThrownBy(() -> GroupRules.requirePossibleInviteCode("AB\u0000CD"))
        .isInstanceOf(GroupNotFoundException.class);
  }

  @Test
  void requirePossibleInviteCode_withLettersAndDigits_passes() {
    assertThatCode(() -> GroupRules.requirePossibleInviteCode("ABCDEFGH23"))
        .doesNotThrowAnyException();
  }
}
