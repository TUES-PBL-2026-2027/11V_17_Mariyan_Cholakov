package bg.deuce.group.domain;

/** A group as one of its members sees it. */
public record GroupDetails(
    Long id,
    String name,
    String description,
    String inviteCode,
    long memberCount,
    GroupRole myRole) {
  public static GroupDetails of(Group group, GroupRole myRole, long memberCount) {
    return new GroupDetails(
        group.getId(),
        group.getName(),
        group.getDescription(),
        group.getInviteCode(),
        memberCount,
        myRole);
  }
}
