package bg.deuce.group;

public record MyGroupResponse(Long id, String name, GroupRole role, long memberCount) {}
