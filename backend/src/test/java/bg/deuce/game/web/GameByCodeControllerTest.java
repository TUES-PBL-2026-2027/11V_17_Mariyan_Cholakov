package bg.deuce.game.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.rating.domain.Rating;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class GameByCodeControllerTest extends GameApiTestBase {

  @Test
  void byCode_openGame_isShownToAStranger() {
    long game = postGame(ivan, null);

    MvcTestResult response = getByCode(petar, shareCodeOf(game));

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.id").isEqualTo((int) game);
    assertThat(response).bodyJson().extractingPath("$.shareCode").isEqualTo(shareCodeOf(game));
  }

  @Test
  void byCode_groupGame_isNotFoundForANonMemberAndShownToAMember() {
    long group = fixture.createGroup(ivan);
    fixture.joinGroup(maria, group);
    long game = postGame(ivan, group);

    assertThat(getByCode(petar, shareCodeOf(game))).hasStatus(404);
    assertThat(getByCode(maria, shareCodeOf(game))).hasStatusOk();
  }

  @ParameterizedTest
  @ValueSource(strings = {"AAAAAAAAAA", "not-a-code", "AAAAAAAAAAAAAAAAAAAAAAAAA"})
  void byCode_unknownOrMalformedCode_returnsNotFound(String code) {
    assertThat(
            mvc.get()
                .uri("/api/games/by-code/{code}", code)
                .header("Authorization", ivan)
                .exchange())
        .hasStatus(404);
  }

  @Test
  void byCode_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/games/by-code/AAAAAAAAAA").exchange()).hasStatus(401);
  }

  @Test
  void game_listsEachPlayersLevelRatingAndReliability() {
    long game = postGame(ivan, null);
    fixture.send("POST", maria, "/api/games/" + game + "/join", null);
    jdbc.update(
        "UPDATE player_profiles SET reliability = 80 WHERE user_id = ?", fixture.userId(maria));
    BigDecimal mariaRating =
        jdbc.queryForObject(
            "SELECT rating FROM ratings WHERE user_id = ?",
            BigDecimal.class,
            fixture.userId(maria));

    MvcTestResult response = fixture.send("GET", petar, "/api/games/" + game, null);

    assertThat(response)
        .bodyJson()
        .extractingPath("$.participants[1].displayName")
        .isEqualTo("Maria");
    assertThat(response).bodyJson().extractingPath("$.participants[1].ntrp").isEqualTo(3.5);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.participants[1].rating")
        .isEqualTo(mariaRating.doubleValue());
    assertThat(response).bodyJson().extractingPath("$.participants[1].reliability").isEqualTo(80);
    assertThat(response).bodyJson().extractingPath("$.participants[0].reliability").isEqualTo(100);
  }

  @Test
  void game_playerIsProvisionalBelowTheThresholdAndNotAtIt() {
    long game = postGame(ivan, null);
    long ivanId = fixture.userId(ivan);

    setRatedMatches(ivanId, Rating.PROVISIONAL_MATCHES - 1);
    assertThat(provisionalOfAuthor(game)).isEqualTo(true);

    setRatedMatches(ivanId, Rating.PROVISIONAL_MATCHES);
    assertThat(provisionalOfAuthor(game)).isEqualTo(false);
  }

  @Test
  void game_playerWithoutProfileOrRating_staysInTheListWithEmptyValues() {
    long game = postGame(ivan, null);
    fixture.send("POST", maria, "/api/games/" + game + "/join", null);
    long mariaId = fixture.userId(maria);
    jdbc.update("DELETE FROM ratings WHERE user_id = ?", mariaId);
    jdbc.update("DELETE FROM player_profiles WHERE user_id = ?", mariaId);

    MvcTestResult response = fixture.send("GET", petar, "/api/games/" + game, null);

    assertThat(response).bodyJson().extractingPath("$.participants").asArray().hasSize(2);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.participants[1].displayName")
        .isEqualTo("Maria");
    assertThat(response).bodyJson().extractingPath("$.participants[1].rating").isNull();
    assertThat(response).bodyJson().extractingPath("$.participants[1].ntrp").isNull();
    assertThat(response).bodyJson().extractingPath("$.participants[1].provisional").isEqualTo(true);
  }

  private Object provisionalOfAuthor(long game) {
    MvcTestResult response = fixture.send("GET", ivan, "/api/games/" + game, null);
    return assertThat(response).bodyJson().extractingPath("$.participants[0].provisional").actual();
  }

  private void setRatedMatches(long userId, int ratedMatches) {
    jdbc.update("UPDATE ratings SET rated_matches = ? WHERE user_id = ?", ratedMatches, userId);
  }
}
