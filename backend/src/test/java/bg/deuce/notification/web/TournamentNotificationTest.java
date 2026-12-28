package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.tournament.web.TournamentApiTestBase;
import org.junit.jupiter.api.Test;

class TournamentNotificationTest extends TournamentApiTestBase {

  @Test
  void draw_tellsEveryEntrant_andALaterMatchTellsBothPlayers() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    assertThat(countOfKind("TOURNAMENT_DRAWN")).isEqualTo(3);
    assertThat(countOfKind("TOURNAMENT_MATCH")).isZero();

    playSecondWins(tournament, matchAt(tournament, 1, 2));

    assertThat(countOfKind("TOURNAMENT_MATCH")).isEqualTo(2);
    assertThat(send("GET", players.getFirst(), "/api/notifications", null))
        .bodyJson()
        .extractingPath("$.items[?(@.kind == 'TOURNAMENT_MATCH')].actorName")
        .asArray()
        .containsExactly("Player 3");
  }

  private int countOfKind(String kind) {
    return jdbc.queryForObject(
        "SELECT count(*) FROM notifications WHERE kind = ?", Integer.class, kind);
  }
}
