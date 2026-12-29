package bg.deuce.tournament.web;

import bg.deuce.common.Text;
import bg.deuce.tournament.domain.SlotChange;
import bg.deuce.tournament.domain.TournamentMatch;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record SlotRequest(
    @NotBlank
        @Size(max = TournamentMatch.COURT_LABEL_MAX_LENGTH)
        @Pattern(regexp = Text.WITHOUT_NUL)
        @Pattern(regexp = Text.VISIBLE_UNLESS_BLANK)
        String courtLabel,
    @NotNull Instant startsAt) {

  SlotChange toChange() {
    return new SlotChange(courtLabel, startsAt);
  }
}
