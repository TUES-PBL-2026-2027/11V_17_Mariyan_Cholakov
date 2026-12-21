package bg.deuce.match.service;

import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchPlayer;
import bg.deuce.user.service.UserService;
import java.util.List;
import org.springframework.stereotype.Component;

/** Turns matches into what a viewer sees, looking up every player's name in one query. */
@Component
public class MatchDetailsAssembler {

  private final UserService userService;

  public MatchDetailsAssembler(UserService userService) {
    this.userService = userService;
  }

  public MatchDetails assemble(Match match, Long viewerId) {
    return assembleAll(List.of(match), viewerId).getFirst();
  }

  public List<MatchDetails> assembleAll(List<Match> matches, Long viewerId) {
    var playerIds =
        matches.stream()
            .flatMap(match -> match.getPlayers().stream())
            .map(MatchPlayer::userId)
            .distinct()
            .toList();
    var names = userService.displayNames(playerIds);
    return matches.stream().map(match -> MatchDetails.of(match, names, viewerId)).toList();
  }
}
