package bg.deuce.group;

public record GroupResponse(
    Long id,
    String name,
    String description,
    String inviteCode,
    long memberCount,
    GroupRole myRole) {

  static GroupResponse from(GroupDetails details) {
    var group = details.group();
    return new GroupResponse(
        group.getId(),
        group.getName(),
        group.getDescription(),
        group.getInviteCode(),
        details.memberCount(),
        details.myRole());
  }
}
