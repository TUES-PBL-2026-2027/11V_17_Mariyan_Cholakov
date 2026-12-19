package bg.deuce.group.web;

import bg.deuce.group.domain.GroupRole;
import jakarta.validation.constraints.NotNull;

// An unknown role name fails while the JSON is read, which is already a 400.
public record ChangeRoleRequest(@NotNull GroupRole role) {}
