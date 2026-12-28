package bg.deuce.match.web;

import bg.deuce.common.Text;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReason;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.domain.Score;
import bg.deuce.match.domain.SetScore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Disputing a score. The proposed sets are the score the caller says is right, from side 1's point
 * of view like the match's own sets, not from the caller's. They are required when the reason is
 * WRONG_SCORE and refused when it is DIDNT_PLAY.
 */
public record DisputeRequest(
    @NotNull DisputeReason reason,
    @Size(max = Dispute.COMMENT_MAX_LENGTH) @Pattern(regexp = Text.WITHOUT_NUL) String comment,
    @Size(min = 1, max = MatchRules.MAX_SETS) List<@NotNull @Valid SetScore> proposedSets) {

  DisputeReport toReport() {
    Score proposal = proposedSets == null ? null : SetScore.toScore(proposedSets);
    return new DisputeReport(reason, comment, proposal);
  }
}
