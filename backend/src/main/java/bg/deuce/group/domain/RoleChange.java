package bg.deuce.group.domain;

/** Which member gets which role. */
public record RoleChange(Long targetId, GroupRole newRole) {}
