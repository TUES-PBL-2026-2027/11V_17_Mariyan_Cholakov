package bg.deuce.user.web;

import bg.deuce.common.Text;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record LoginRequest(
    @NotBlank @Pattern(regexp = Text.WITHOUT_NUL) String email, @NotBlank String password) {}
