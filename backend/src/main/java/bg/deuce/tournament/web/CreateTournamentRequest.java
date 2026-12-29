package bg.deuce.tournament.web;

import bg.deuce.common.Text;
import bg.deuce.tournament.domain.NewTournament;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentFormatType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CreateTournamentRequest(
    @NotBlank
        @Size(max = Tournament.NAME_MAX_LENGTH)
        @Pattern(regexp = Text.WITHOUT_NUL)
        @Pattern(regexp = Text.VISIBLE_UNLESS_BLANK)
        String name,
    @NotNull TournamentFormatType format,
    @NotNull LocalDate startsOn) {

  NewTournament toNewTournament(Long groupId, Long createdBy) {
    return new NewTournament(groupId, name.strip(), format, startsOn, createdBy);
  }
}
