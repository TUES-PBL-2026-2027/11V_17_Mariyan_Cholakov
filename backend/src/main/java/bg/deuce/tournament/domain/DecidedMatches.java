package bg.deuce.tournament.domain;

import bg.deuce.match.domain.SetScore;
import java.util.List;
import java.util.Map;

/**
 * A drawn tournament as a format reads it for its table and winner: the matches, the seed of every
 * entrant and the sets of each played match from its first player's side, by tournament match id.
 */
public record DecidedMatches(
    List<TournamentMatch> matches,
    Map<Long, Integer> seeds,
    Map<Long, List<SetScore>> setsByMatch) {

  public List<SetScore> setsOf(TournamentMatch match) {
    return setsByMatch.getOrDefault(match.getId(), List.of());
  }
}
