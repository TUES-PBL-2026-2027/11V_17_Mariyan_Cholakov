package bg.deuce.match.service;

import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchViewer;
import bg.deuce.match.repository.DisputeRepository;
import bg.deuce.user.service.UserService;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** Turns matches into what a viewer sees, looking up every player's name in one query. */
@Component
public class MatchDetailsAssembler {

  private final UserService userService;
  private final DisputeRepository disputes;

  public MatchDetailsAssembler(UserService userService, DisputeRepository disputes) {
    this.userService = userService;
    this.disputes = disputes;
  }

  public MatchDetails assemble(Match match, Long viewerId) {
    return assembleAll(List.of(match), viewerId).getFirst();
  }

  public List<MatchDetails> assembleAll(List<Match> matches, Long viewerId) {
    List<Long> playerIds =
        matches.stream()
            .flatMap(match -> Stream.concat(match.side1().stream(), match.side2().stream()))
            .distinct()
            .toList();
    var viewer = new MatchViewer(viewerId, userService.displayNames(playerIds));
    Map<Long, Dispute> disputeOf = disputesOf(matches);
    return matches.stream()
        .map(match -> MatchDetails.of(match, disputeOf.get(match.getId()), viewer))
        .toList();
  }

  // One query for all the matches; most have no dispute.
  private Map<Long, Dispute> disputesOf(List<Match> matches) {
    List<Long> ids = matches.stream().map(Match::getId).toList();
    return disputes.findByMatchIdIn(ids).stream()
        .collect(Collectors.toMap(Dispute::getMatchId, Function.identity()));
  }
}
