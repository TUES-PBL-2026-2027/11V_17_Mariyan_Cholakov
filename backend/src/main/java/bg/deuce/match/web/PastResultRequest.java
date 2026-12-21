package bg.deuce.match.web;

import bg.deuce.match.domain.MatchFormat;
import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.domain.PastResult;
import bg.deuce.match.domain.SetScore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/** An older match of a group. The sets are written from side 1's point of view. */
public record PastResultRequest(
    @NotNull MatchFormat format,
    @NotNull Instant playedAt,
    @NotEmpty @Size(max = PLAYERS_PER_SIDE_MAX) List<@NotNull Long> side1,
    @NotEmpty @Size(max = PLAYERS_PER_SIDE_MAX) List<@NotNull Long> side2,
    @NotEmpty @Size(max = MatchRules.MAX_SETS) List<@NotNull @Valid SetScore> sets) {

  // Doubles, the largest side. The match itself checks the exact number for its format.
  static final int PLAYERS_PER_SIDE_MAX = 2;

  PastResult toResult() {
    return new PastResult(format, playedAt, side1, side2, SetScore.toScore(sets));
  }
}
