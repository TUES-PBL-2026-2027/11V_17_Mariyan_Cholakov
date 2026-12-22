package bg.deuce.match.domain;

import java.time.Instant;
import java.util.List;

/** One match between two players as the viewer saw it: their own side's score first. */
public record HeadToHeadMatch(Long matchId, Instant playedAt, List<SetScore> sets, boolean won) {

  /** The viewer must be a player of the match. */
  public static HeadToHeadMatch of(Match match, Long viewerId) {
    int side = match.sideOf(viewerId).orElseThrow();
    List<SetScore> sets = match.score().sets().stream().map(SetScore::of).toList();
    return new HeadToHeadMatch(
        match.getId(),
        match.getPlayedAt(),
        side == MatchRules.FIRST_SIDE ? sets : sets.stream().map(SetScore::swapped).toList(),
        match.getWinnerSide() == side);
  }
}
