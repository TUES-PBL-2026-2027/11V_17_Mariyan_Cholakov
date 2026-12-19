package bg.deuce.group.web;

import bg.deuce.common.Text;
import bg.deuce.group.domain.Group;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateGroupRequest(
    @NotBlank @Size(max = Group.NAME_MAX_LENGTH) @Pattern(regexp = Text.WITHOUT_NUL) String name,
    @Size(max = Group.DESCRIPTION_MAX_LENGTH) @Pattern(regexp = Text.WITHOUT_NUL)
        String description) {}
