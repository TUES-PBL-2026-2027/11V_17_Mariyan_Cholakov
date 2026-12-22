package bg.deuce.group.domain;

/** All a stranger holding an invite code may learn about the group before joining. */
public record GroupPreview(String name, long memberCount) {}
