package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Random;
import org.junit.jupiter.api.Test;

class InviteCodeGeneratorTest {

  private static final int SAMPLE_SIZE = 2_000;
  private static final String AMBIGUOUS = "0O1lI";

  @Test
  void next_always_hasTheConfiguredLength() {
    var generator = new InviteCodeGenerator(new Random(1));

    for (int i = 0; i < SAMPLE_SIZE; i++) {
      assertThat(generator.next()).hasSize(InviteCodeGenerator.CODE_LENGTH);
    }
  }

  @Test
  void next_always_usesOnlyTheAlphabet() {
    var generator = new InviteCodeGenerator(new Random(2));

    for (int i = 0; i < SAMPLE_SIZE; i++) {
      assertThat(
              generator.next().chars().allMatch(c -> InviteCodeGenerator.ALPHABET.indexOf(c) >= 0))
          .isTrue();
    }
  }

  @Test
  void next_always_avoidsAmbiguousCharacters() {
    var generator = new InviteCodeGenerator(new Random(3));

    for (int i = 0; i < SAMPLE_SIZE; i++) {
      String code = generator.next();
      for (char c : AMBIGUOUS.toCharArray()) {
        assertThat(code).doesNotContain(String.valueOf(c));
      }
    }
  }

  @Test
  void next_sameSeed_givesSameCodes() {
    var first = new InviteCodeGenerator(new Random(42));
    var second = new InviteCodeGenerator(new Random(42));

    assertThat(first.next()).isEqualTo(second.next());
    assertThat(first.next()).isEqualTo(second.next());
  }

  @Test
  void next_manyCalls_givesDifferentCodes() {
    var generator = new InviteCodeGenerator(new Random(4));
    var seen = new HashSet<String>();

    for (int i = 0; i < SAMPLE_SIZE; i++) {
      seen.add(generator.next());
    }

    assertThat(seen).hasSize(SAMPLE_SIZE);
  }
}
