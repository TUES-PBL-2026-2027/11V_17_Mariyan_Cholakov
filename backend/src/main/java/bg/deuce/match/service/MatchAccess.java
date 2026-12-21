package bg.deuce.match.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.repository.MatchRepository;
import org.springframework.stereotype.Component;

/** Finds a match for someone who may see it. For anyone else the match does not exist. */
@Component
public class MatchAccess {

  private final MatchRepository matches;
  private final GroupService groupService;

  public MatchAccess(MatchRepository matches, GroupService groupService) {
    this.matches = matches;
    this.groupService = groupService;
  }

  /** Its players and the members of its group may see it. */
  Match find(Long userId, Long matchId) {
    Match match = matches.findById(matchId).orElseThrow(MatchNotFoundException::new);
    return requireVisible(match, userId);
  }

  /** As {@link #find}, with the row locked until the transaction ends. */
  Match findForUpdate(Long userId, Long matchId) {
    Match match = matches.findByIdForUpdate(matchId).orElseThrow(MatchNotFoundException::new);
    return requireVisible(match, userId);
  }

  private Match requireVisible(Match match, Long userId) {
    if (!match.isPlayer(userId) && !isGroupMember(match, userId)) {
      throw new MatchNotFoundException();
    }
    return match;
  }

  // A deleted group has no members left, so its matches are visible to their players only.
  private boolean isGroupMember(Match match, Long userId) {
    return match.getGroupId() != null && groupService.isMember(userId, match.getGroupId());
  }
}
