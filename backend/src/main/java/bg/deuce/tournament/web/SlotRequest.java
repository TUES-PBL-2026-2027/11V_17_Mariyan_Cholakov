package bg.deuce.tournament.web;

import bg.deuce.tournament.domain.SlotChange;
import bg.deuce.tournament.domain.TournamentMatch;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record SlotRequest(
    @NotBlank @Size(max = TournamentMatch.COURT_LABEL_MAX_LENGTH) String courtLabel,
    @NotNull Instant startsAt) {

  SlotChange toChange() {
    return new SlotChange(courtLabel, startsAt);
  }
}
