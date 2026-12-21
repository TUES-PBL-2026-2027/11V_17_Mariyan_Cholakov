package bg.deuce.ranking.service;

import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.service.GroupService;
import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingKeys;
import org.springframework.stereotype.Component;

/** The members of one group, for a member of it; the key is the group id. */
@Component
public class GroupScope implements RankingScope {

  private static final String CONDITION =
      "EXISTS (SELECT 1 FROM group_members gm WHERE gm.user_id = r.user_id"
          + " AND gm.group_id = :groupId)";

  private final GroupService groups;

  public GroupScope(GroupService groups) {
    this.groups = groups;
  }

  @Override
  public String key() {
    return "group";
  }

  /**
   * A non-member gets "not found", so group ids cannot be probed; a deleted group has no members.
   */
  @Override
  public RankingFilter filterFor(Long userId, String key) {
    long groupId = RankingKeys.requireNumber(key);
    if (!groups.isMember(userId, groupId)) {
      throw new GroupNotFoundException();
    }
    return RankingFilter.of(CONDITION, "groupId", groupId);
  }
}
