package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TextTest {

  @ParameterizedTest
  @ValueSource(
      strings = {
        "",
        " ",
        "\u00a0\u2003\u3000",
        "\u200b\u200d\u2060\ufeff",
        "\u115f\u1160\u2800\u3164\uffa0",
        "\u034f\ufe0f"
      })
  void hasVisibleCharacter_onlyInvisibleOnes_isFalse(String text) {
    assertThat(Text.hasVisibleCharacter(text)).isFalse();
  }

  // Cyrillic, punctuation, an emoji joined by invisible characters and a name over two lines.
  @ParameterizedTest
  @ValueSource(strings = {"Иван", "-", "\ud83c\udfbe", "\ud83d\udc68\u200d\ud83d\udc69", " a\nb "})
  void hasVisibleCharacter_atLeastOneThatShows_isTrue(String text) {
    assertThat(Text.hasVisibleCharacter(text)).isTrue();
  }
}
