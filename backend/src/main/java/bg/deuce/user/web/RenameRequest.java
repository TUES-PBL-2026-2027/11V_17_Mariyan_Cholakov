package bg.deuce.user.web;

import bg.deuce.common.Text;
import bg.deuce.user.domain.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RenameRequest(
    @NotBlank
        @Size(max = User.DISPLAY_NAME_MAX_LENGTH)
        @Pattern(regexp = Text.WITHOUT_NUL)
        @Pattern(regexp = Text.VISIBLE_UNLESS_BLANK)
        String displayName) {}
