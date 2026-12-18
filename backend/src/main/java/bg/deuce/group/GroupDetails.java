package bg.deuce.group;

/** A group as one of its members sees it. */
public record GroupDetails(Group group, GroupRole myRole, long memberCount) {}
