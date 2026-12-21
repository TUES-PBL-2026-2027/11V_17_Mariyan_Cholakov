package bg.deuce.match.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchFilter;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.domain.MatchPage;
import bg.deuce.match.repository.MatchRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading matches: one by id, or a player's own list. */
@Service
public class MatchQueryService {

  private final MatchRepository matches;
  private final GroupService groupService;
  private final MatchDetailsAssembler assembler;

  public MatchQueryService(
      MatchRepository matches, GroupService groupService, MatchDetailsAssembler assembler) {
    this.matches = matches;
    this.groupService = groupService;
    this.assembler = assembler;
  }

  /** Its players and the members of its group may read it; for anyone else it does not exist. */
  @Transactional(readOnly = true)
  public MatchDetails get(Long userId, Long matchId) {
    var match = matches.findById(matchId).orElseThrow(MatchNotFoundException::new);
    if (!isPlayer(match, userId) && !isGroupMember(match, userId)) {
      throw new MatchNotFoundException();
    }
    return assembler.assemble(match, userId);
  }

  @Transactional(readOnly = true)
  public MatchPage listOf(Long userId, MatchFilter filter) {
    var slice =
        matches.findOfPlayer(
            userId, filter.statuses(), PageRequest.of(filter.page(), filter.size()));
    return new MatchPage(
        assembler.assembleAll(slice.getContent(), userId),
        filter.page(),
        filter.size(),
        slice.hasNext());
  }

  private static boolean isPlayer(Match match, Long userId) {
    return match.isPlayer(userId);
  }

  // A deleted group has no members left, so its matches are visible to their players only.
  private boolean isGroupMember(Match match, Long userId) {
    return match.getGroupId() != null && groupService.isMember(userId, match.getGroupId());
  }
}
