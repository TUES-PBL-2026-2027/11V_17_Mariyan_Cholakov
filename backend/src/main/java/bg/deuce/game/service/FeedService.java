package bg.deuce.game.service;

import bg.deuce.game.domain.FeedFilter;
import bg.deuce.game.domain.FeedItem;
import bg.deuce.game.domain.FeedPage;
import bg.deuce.game.domain.FeedPlayer;
import bg.deuce.game.domain.FeedPlayerRow;
import bg.deuce.game.domain.FeedRow;
import bg.deuce.game.domain.FeedRules;
import bg.deuce.game.domain.FeedSearch;
import bg.deuce.game.repository.GameParticipantRepository;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.service.GroupService;
import bg.deuce.user.service.ProfileService;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lists the open games near a player. */
@Service
public class FeedService {

  private final GamePostRepository games;
  private final GameParticipantRepository participants;
  private final ProfileService profileService;
  private final GroupService groupService;
  private final Clock clock;

  public FeedService(
      GamePostRepository games,
      GameParticipantRepository participants,
      ProfileService profileService,
      GroupService groupService,
      Clock clock) {
    this.games = games;
    this.participants = participants;
    this.profileService = profileService;
    this.groupService = groupService;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public FeedPage list(Long userId, FeedFilter requested) {
    FeedFilter filter = FeedRules.check(requested);
    Long districtId = profileService.get(userId).districtId();
    if (filter.groupId() != null && !groupService.isMember(userId, filter.groupId())) {
      throw new GroupNotFoundException();
    }
    List<FeedRow> rows =
        games.findFeed(new FeedSearch(userId, districtId, clock.instant(), filter));
    List<FeedItem> items = withPlayers(rows.stream().limit(filter.size()).toList());
    return new FeedPage(items, filter.page(), filter.size(), rows.size() > filter.size());
  }

  // One query for the players of the whole page, not one for each game.
  private List<FeedItem> withPlayers(List<FeedRow> rows) {
    List<Long> ids = rows.stream().map(FeedRow::getId).toList();
    Map<Long, List<FeedPlayer>> players =
        participants.findFeedPlayers(ids).stream()
            .collect(
                Collectors.groupingBy(
                    FeedPlayerRow::gameId,
                    Collectors.mapping(FeedPlayerRow::player, Collectors.toList())));
    return rows.stream()
        .map(row -> FeedItem.from(row, players.getOrDefault(row.getId(), List.of())))
        .toList();
  }
}
