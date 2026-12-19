package bg.deuce.game;

import bg.deuce.group.GroupNotFoundException;
import bg.deuce.group.GroupService;
import bg.deuce.user.ProfileService;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lists the open games near a player. */
@Service
public class FeedService {

  private final GamePostRepository games;
  private final ProfileService profileService;
  private final GroupService groupService;
  private final Clock clock;

  public FeedService(
      GamePostRepository games,
      ProfileService profileService,
      GroupService groupService,
      Clock clock) {
    this.games = games;
    this.profileService = profileService;
    this.groupService = groupService;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public FeedPage list(Long userId, FeedFilter requested) {
    var filter = FeedRules.check(requested);
    var districtId = profileService.get(userId).getDistrict().getId();
    if (filter.groupId() != null && !groupService.isMember(userId, filter.groupId())) {
      throw new GroupNotFoundException();
    }
    var rows = games.findFeed(new FeedSearch(userId, districtId, clock.instant(), filter));
    var items = rows.stream().limit(filter.size()).map(FeedItem::from).toList();
    return new FeedPage(items, filter.page(), filter.size(), rows.size() > filter.size());
  }
}
