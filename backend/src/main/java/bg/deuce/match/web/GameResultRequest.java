package bg.deuce.match.web;

import bg.deuce.match.domain.GameResult;
import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.domain.SetScore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** The score after a game, with the caller's side as side 1. The partner is for doubles only. */
public record GameResultRequest(
    Long partnerId,
    @NotEmpty @Size(max = MatchRules.MAX_SETS) List<@NotNull @Valid SetScore> sets) {

  GameResult toResult() {
    return new GameResult(partnerId, SetScore.toScore(sets));
  }
}
