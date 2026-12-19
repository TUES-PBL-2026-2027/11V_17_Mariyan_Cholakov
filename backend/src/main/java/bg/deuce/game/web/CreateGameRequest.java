package bg.deuce.game.web;

import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GamePost;
import bg.deuce.game.domain.NewGame;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;

// The time and level rules are checked in GameRules, not repeated here.
public record CreateGameRequest(
    @NotNull Long clubId,
    Long groupId,
    @NotNull GameFormat format,
    @NotNull Instant startsAt,
    @NotNull Instant endsAt,
    @NotNull BigDecimal levelMin,
    @NotNull BigDecimal levelMax,
    Boolean courtBooked,
    // PostgreSQL text cannot hold the NUL character.
    @Size(max = GamePost.NOTE_MAX_LENGTH) @Pattern(regexp = "[^\\x00]*") String note) {

  NewGame toNewGame() {
    return new NewGame(
        clubId,
        groupId,
        format,
        startsAt,
        endsAt,
        levelMin,
        levelMax,
        Boolean.TRUE.equals(courtBooked),
        note == null || note.isBlank() ? null : note.strip());
  }
}
