package bg.deuce.tournament.web;

import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.domain.Score;
import bg.deuce.match.domain.SetScore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** The score of a tournament match, with the caller's side first. */
public record TournamentResultRequest(
    @NotEmpty @Size(max = MatchRules.MAX_SETS) List<@NotNull @Valid SetScore> sets) {

  Score toScore() {
    return SetScore.toScore(sets);
  }
}
