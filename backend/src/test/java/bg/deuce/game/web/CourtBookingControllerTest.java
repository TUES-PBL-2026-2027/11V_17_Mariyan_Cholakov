package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class CourtBookingControllerTest extends GameApiTestBase {

  @Test
  void courtBooking_authorSetsAndUnsetsIt() {
    long game = postGame(ivan, null);

    MvcTestResult booked = book(ivan, game, "{\"booked\": true}");
    assertThat(booked).hasStatusOk();
    assertThat(booked).bodyJson().extractingPath("$.courtBooked").isEqualTo(true);
    assertThat(courtBookedInDatabase(game)).isTrue();

    MvcTestResult unbooked = book(ivan, game, "{\"booked\": false}");
    assertThat(unbooked).bodyJson().extractingPath("$.courtBooked").isEqualTo(false);
    assertThat(courtBookedInDatabase(game)).isFalse();
  }

  @Test
  void courtBooking_anotherPlayer_getsTheStatusOfCancellingSomeoneElsesGame() {
    long game = postGame(ivan, null);
    fixture.send("POST", maria, "/api/games/" + game + "/join", null);
    int cancelStatus =
        fixture
            .send("POST", maria, "/api/games/" + game + "/cancel", null)
            .getResponse()
            .getStatus();

    MvcTestResult refused = book(maria, game, "{\"booked\": true}");

    assertThat(refused).hasStatus(cancelStatus);
    assertThat(courtBookedInDatabase(game)).isFalse();
  }

  @Test
  void courtBooking_gameThatStarted_isRefused() {
    long game = postGame(ivan, null);
    fixture.moveStart(game, Instant.now().minus(Duration.ofHours(1)));

    assertThat(book(ivan, game, "{\"booked\": true}")).hasStatus(409);
  }

  @Test
  void courtBooking_cancelledGame_isRefused() {
    long game = postGame(ivan, null);
    fixture.send("POST", ivan, "/api/games/" + game + "/cancel", null);

    assertThat(book(ivan, game, "{\"booked\": true}")).hasStatus(409);
  }

  @ParameterizedTest
  @ValueSource(strings = {"{}", "{\"booked\": null}", "{\"booked\": \"yes\"}"})
  void courtBooking_missingOrBadValue_returnsBadRequest(String body) {
    long game = postGame(ivan, null);

    assertThat(book(ivan, game, body)).hasStatus(400);
  }

  @Test
  void courtBooking_withoutToken_returnsUnauthorized() {
    assertThat(
            mvc.put()
                .uri("/api/games/1/court-booking")
                .contentType("application/json")
                .content("{\"booked\": true}")
                .exchange())
        .hasStatus(401);
  }

  private MvcTestResult book(String token, long game, String json) {
    return fixture.send("PUT", token, "/api/games/" + game + "/court-booking", json);
  }

  private boolean courtBookedInDatabase(long game) {
    return jdbc.queryForObject(
        "SELECT court_booked FROM game_posts WHERE id = ?", Boolean.class, game);
  }
}
