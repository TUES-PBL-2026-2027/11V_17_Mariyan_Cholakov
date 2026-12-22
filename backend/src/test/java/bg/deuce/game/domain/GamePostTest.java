package bg.deuce.game.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class GamePostTest {

  private static final Long AUTHOR_ID = 1L;
  private static final Long PLAYER_ID = 2L;
  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final Instant START = NOW.plusSeconds(3600);

  @Test
  void join_lastPlace_makesTheGameFull() {
    GamePost game = game(GameFormat.SINGLES);

    game.join(false, 1, NOW);

    assertThat(game.getStatus()).isEqualTo(GameStatus.FULL);
  }

  @Test
  void join_withPlacesLeft_keepsTheGameOpen() {
    GamePost game = game(GameFormat.DOUBLES);

    game.join(false, 2, NOW);

    assertThat(game.getStatus()).isEqualTo(GameStatus.OPEN);
  }

  @Test
  void join_fullGame_throws() {
    GamePost game = game(GameFormat.SINGLES);

    assertThatThrownBy(() -> game.join(false, 2, NOW)).isInstanceOf(GameFullException.class);
  }

  @Test
  void join_twice_throws() {
    GamePost game = game(GameFormat.DOUBLES);

    assertThatThrownBy(() -> game.join(true, 2, NOW)).isInstanceOf(AlreadyJoinedException.class);
  }

  @Test
  void leave_fullGame_opensItAgain() {
    GamePost game = game(GameFormat.SINGLES);
    game.join(false, 1, NOW);

    game.leave(PLAYER_ID, true, NOW);

    assertThat(game.getStatus()).isEqualTo(GameStatus.OPEN);
  }

  @Test
  void leave_byTheAuthor_throws() {
    GamePost game = game(GameFormat.SINGLES);

    assertThatThrownBy(() -> game.leave(AUTHOR_ID, true, NOW))
        .isInstanceOf(AuthorCannotLeaveException.class);
  }

  @Test
  void leave_whenNotInTheGame_throws() {
    GamePost game = game(GameFormat.SINGLES);

    assertThatThrownBy(() -> game.leave(PLAYER_ID, false, NOW))
        .isInstanceOf(NotInGameException.class);
  }

  @Test
  void cancel_byTheAuthor_cancels() {
    GamePost game = game(GameFormat.SINGLES);

    game.cancel(AUTHOR_ID, NOW);

    assertThat(game.getStatus()).isEqualTo(GameStatus.CANCELLED);
  }

  @Test
  void cancel_bySomeoneElse_throws() {
    GamePost game = game(GameFormat.SINGLES);

    assertThatThrownBy(() -> game.cancel(PLAYER_ID, NOW))
        .isInstanceOf(NotGameAuthorException.class);
  }

  @Test
  void markCourtBooked_byTheAuthor_setsAndClearsIt() {
    GamePost game = game(GameFormat.SINGLES);

    game.markCourtBooked(AUTHOR_ID, true, NOW);
    assertThat(game.isCourtBooked()).isTrue();

    game.markCourtBooked(AUTHOR_ID, false, NOW);
    assertThat(game.isCourtBooked()).isFalse();
  }

  @Test
  void markCourtBooked_bySomeoneElse_throws() {
    GamePost game = game(GameFormat.SINGLES);

    assertThatThrownBy(() -> game.markCourtBooked(PLAYER_ID, true, NOW))
        .isInstanceOf(NotGameAuthorException.class);
    assertThat(game.isCourtBooked()).isFalse();
  }

  @Test
  void everyChange_afterCancelling_throws() {
    GamePost game = game(GameFormat.DOUBLES);
    game.cancel(AUTHOR_ID, NOW);

    assertClosed(game, NOW);
  }

  @Test
  void everyChange_fromTheStartTimeOn_throws() {
    assertClosed(game(GameFormat.DOUBLES), START);
    assertClosed(game(GameFormat.DOUBLES), START.plusSeconds(1));
  }

  private static void assertClosed(GamePost game, Instant now) {
    assertThatThrownBy(() -> game.join(false, 1, now)).isInstanceOf(GameClosedException.class);
    assertThatThrownBy(() -> game.leave(PLAYER_ID, true, now))
        .isInstanceOf(GameClosedException.class);
    assertThatThrownBy(() -> game.cancel(AUTHOR_ID, now)).isInstanceOf(GameClosedException.class);
    assertThatThrownBy(() -> game.markCourtBooked(AUTHOR_ID, true, now))
        .isInstanceOf(GameClosedException.class);
  }

  private static GamePost game(GameFormat format) {
    NewGame terms =
        new NewGame(
            1L,
            null,
            format,
            START,
            START.plusSeconds(3600),
            new BigDecimal("3.0"),
            new BigDecimal("4.0"),
            false,
            null);
    return GamePost.open(AUTHOR_ID, "ABCDEFGHJK", terms);
  }
}
