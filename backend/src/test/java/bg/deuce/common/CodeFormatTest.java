package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Random;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CodeFormatTest {

  @Test
  void isPossible_codeTheGeneratorMakes_isTrue() {
    var generator = new InviteCodeGenerator(new Random(1));

    assertThat(CodeFormat.isPossible(generator.next())).isTrue();
  }

  @Test
  void isPossible_atTheColumnLimit_isTrueAndOneOverIsFalse() {
    assertThat(CodeFormat.isPossible("A".repeat(CodeFormat.MAX_LENGTH))).isTrue();
    assertThat(CodeFormat.isPossible("A".repeat(CodeFormat.MAX_LENGTH + 1))).isFalse();
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "not-a-code", "AB\u0000CD", "AB CD", "ÄBCD"})
  void isPossible_badCharactersOrEmpty_isFalse(String code) {
    assertThat(CodeFormat.isPossible(code)).isFalse();
  }
}
