package bg.deuce.game.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ShareCodeTest {

  @Test
  void requirePossible_withNulCharacter_isNotFound() {
    assertThatThrownBy(() -> ShareCode.requirePossible("AB\u0000CD"))
        .isInstanceOf(GameNotFoundException.class);
  }

  @Test
  void requirePossible_withLettersAndDigits_passes() {
    assertThatCode(() -> ShareCode.requirePossible("ABCDEFGH23")).doesNotThrowAnyException();
  }
}
