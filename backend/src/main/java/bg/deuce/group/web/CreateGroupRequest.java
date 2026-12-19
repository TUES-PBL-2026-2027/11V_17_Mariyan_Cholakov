package bg.deuce.group.web;

import bg.deuce.group.domain.Group;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateGroupRequest(
    @NotBlank @Size(max = Group.NAME_MAX_LENGTH) String name,
    @Size(max = Group.DESCRIPTION_MAX_LENGTH) String description) {}
