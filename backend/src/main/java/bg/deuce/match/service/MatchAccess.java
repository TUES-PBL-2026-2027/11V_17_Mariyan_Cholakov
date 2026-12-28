package bg.deuce.match.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.repository.MatchRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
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

  /** Which of the matches the user may see, asking once per group however many matches. */
  List<Match> visibleAmong(Long userId, List<Match> found) {
    Map<Long, Boolean> membership = new HashMap<>();
    Predicate<Long> isMember =
        groupId -> membership.computeIfAbsent(groupId, id -> groupService.isMember(userId, id));
    return found.stream().filter(match -> maySee(match, userId, isMember)).toList();
  }

  private Match requireVisible(Match match, Long userId) {
    if (!maySee(match, userId, groupId -> groupService.isMember(userId, groupId))) {
      throw new MatchNotFoundException();
    }
    return match;
  }

  // A deleted group has no members left, so its matches are visible to their players only.
  private static boolean maySee(Match match, Long userId, Predicate<Long> isMemberOf) {
    return match.isPlayer(userId)
        || match.getGroupId() != null && isMemberOf.test(match.getGroupId());
  }
}
