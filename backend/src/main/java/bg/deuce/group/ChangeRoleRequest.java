package bg.deuce.group;

import jakarta.validation.constraints.NotNull;

// An unknown role name fails while the JSON is read, which is already a 400.
public record ChangeRoleRequest(@NotNull GroupRole role) {}
