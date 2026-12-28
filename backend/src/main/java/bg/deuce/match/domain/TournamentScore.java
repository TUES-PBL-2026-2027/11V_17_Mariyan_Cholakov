package bg.deuce.match.domain;

import java.util.List;

/** What a tournament shows of an entered score. */
public record TournamentScore(
    Long matchId, MatchStatus status, Long enteredBy, List<Long> side1, List<SetScore> sets) {

  public static TournamentScore of(Match match) {
    return new TournamentScore(
        match.getId(),
        match.getStatus(),
        match.getEnteredBy(),
        match.side1(),
        match.score().sets().stream().map(SetScore::of).toList());
  }

  /** The sets with the given player's games first. */
  public List<SetScore> setsFrom(Long userId) {
    return side1.contains(userId) ? sets : sets.stream().map(SetScore::swapped).toList();
  }
}
