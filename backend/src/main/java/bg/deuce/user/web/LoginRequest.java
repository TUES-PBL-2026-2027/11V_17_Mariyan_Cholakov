package bg.deuce.user.web;

import bg.deuce.common.MaxBytes;
import bg.deuce.common.Text;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Only the upper limits of sign-up: a longer value belongs to no account, and BCrypt would cut a
 * longer password down to one that may match.
 */
public record LoginRequest(
    @NotBlank @Size(max = RegisterRequest.MAX_EMAIL_LENGTH) @Pattern(regexp = Text.WITHOUT_NUL)
        String email,
    @NotBlank @MaxBytes(RegisterRequest.MAX_PASSWORD_BYTES) String password) {}
