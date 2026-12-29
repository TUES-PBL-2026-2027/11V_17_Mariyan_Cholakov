package bg.deuce.user.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class GoogleIdentityTest {

  private static final String EMAIL = "ivan.petrov@example.com";

  @Test
  void displayName_withName_usesItStripped() {
    assertThat(identity("  Ivan Petrov  ", EMAIL).displayName()).isEqualTo("Ivan Petrov");
  }

  @ParameterizedTest
  @NullSource
  @ValueSource(strings = {"", "   ", "\0", " \0 \0"})
  void displayName_withoutUsableName_usesTheEmailBeforeTheAt(String name) {
    assertThat(identity(name, EMAIL).displayName()).isEqualTo("ivan.petrov");
  }

  @ParameterizedTest
  @ValueSource(strings = {"\u2003", "\u00a0", "\u200b\u200d", "\u3164"})
  void displayName_nameThatDoesNotShow_usesTheEmailBeforeTheAt(String name) {
    assertThat(identity(name, EMAIL).displayName()).isEqualTo("ivan.petrov");
  }

  @Test
  void displayName_nameWithNul_dropsTheNul() {
    assertThat(identity("Iv\0an", EMAIL).displayName()).isEqualTo("Ivan");
  }

  @Test
  void displayName_longName_isCutToTheLimit() {
    String name = "a".repeat(User.DISPLAY_NAME_MAX_LENGTH + 10);

    assertThat(identity(name, EMAIL).displayName()).hasSize(User.DISPLAY_NAME_MAX_LENGTH);
  }

  @Test
  void displayName_cutThatEndsInSpace_isStrippedAgain() {
    String name = "a".repeat(User.DISPLAY_NAME_MAX_LENGTH - 1) + " b";

    assertThat(identity(name, EMAIL).displayName())
        .isEqualTo("a".repeat(User.DISPLAY_NAME_MAX_LENGTH - 1));
  }

  @Test
  void displayName_cutInsideSurrogatePair_dropsTheWholePair() {
    // The emoji is two chars; the limit falls between them.
    String name = "a".repeat(User.DISPLAY_NAME_MAX_LENGTH - 1) + "😀";

    String result = identity(name, EMAIL).displayName();

    assertThat(result).isEqualTo("a".repeat(User.DISPLAY_NAME_MAX_LENGTH - 1));
  }

  @Test
  void displayName_pairThatFitsExactly_isKept() {
    String name = "a".repeat(User.DISPLAY_NAME_MAX_LENGTH - 2) + "😀";

    assertThat(identity(name, EMAIL).displayName()).isEqualTo(name);
  }

  @Test
  void displayName_longEmailLocalPart_isCutToTheLimit() {
    String email = "b".repeat(User.DISPLAY_NAME_MAX_LENGTH + 5) + "@example.com";

    assertThat(identity(null, email).displayName()).hasSize(User.DISPLAY_NAME_MAX_LENGTH);
  }

  @Test
  void displayName_nothingUsable_fallsBackToAFixedName() {
    assertThat(identity(" ", "@example.com").displayName())
        .isEqualTo(GoogleIdentity.FALLBACK_DISPLAY_NAME);
  }

  private static GoogleIdentity identity(String name, String email) {
    return new GoogleIdentity("subject", email, true, name);
  }
}
