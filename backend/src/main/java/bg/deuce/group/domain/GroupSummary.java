package bg.deuce.group.domain;

public record GroupSummary(Long id, String name, GroupRole role, long memberCount) {}
