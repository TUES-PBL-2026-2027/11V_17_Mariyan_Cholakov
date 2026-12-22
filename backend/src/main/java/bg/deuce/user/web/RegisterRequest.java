package bg.deuce.user.web;

import bg.deuce.common.Text;
import bg.deuce.user.domain.User;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;

public record RegisterRequest(
    @NotBlank
        @Email
        @Size(max = RegisterRequest.MAX_EMAIL_LENGTH)
        @Pattern(regexp = Text.WITHOUT_NUL)
        String email,
    @NotBlank @Size(min = RegisterRequest.MIN_PASSWORD_LENGTH) String password,
    @NotBlank @Size(max = User.DISPLAY_NAME_MAX_LENGTH) @Pattern(regexp = Text.WITHOUT_NUL)
        String displayName) {

  // The longest address the mail standard (RFC 5321) allows.
  static final int MAX_EMAIL_LENGTH = 254;

  static final int MIN_PASSWORD_LENGTH = 8;

  // BCrypt only reads the first 72 bytes, so a longer password would be silently cut short.
  // Counting bytes, not characters, because a Cyrillic letter takes two.
  static final int MAX_PASSWORD_BYTES = 72;

  @JsonIgnore
  @AssertTrue(message = "must be at most 72 bytes long")
  boolean isPasswordWithinBcryptLimit() {
    return password == null
        || password.getBytes(StandardCharsets.UTF_8).length <= MAX_PASSWORD_BYTES;
  }
}
