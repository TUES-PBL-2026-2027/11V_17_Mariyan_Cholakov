package bg.deuce.player.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import java.time.Instant;
import java.util.List;
import org.assertj.core.api.InstanceOfAssertFactories;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class PlayerControllerTest extends PlayerApiTestBase {

  private static final long UNKNOWN_PLAYER = 999_999L;

  @Test
  void player_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/players/1").exchange()).hasStatus(401);
  }

  @Test
  void player_returnsExactlyTheFieldsOfThePublicPage() {
    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$")
        .asInstanceOf(InstanceOfAssertFactories.MAP)
        .containsOnlyKeys(
            "id",
            "displayName",
            "ntrp",
            "districtName",
            "reliability",
            "rating",
            "provisional",
            "ratedMatches",
            "levelProgress",
            "unagreedMatches",
            "headToHead");
  }

  @Test
  void player_neverShowsTheEmailOrTheBirthYear() {
    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).bodyText().doesNotContain("maria@example.com").doesNotContain("birthYear");
  }

  @Test
  void player_headToHead_hasExactlyTheAgreedKeys() {
    seedFor(ivanId, mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response)
        .bodyJson()
        .extractingPath("$.headToHead")
        .asInstanceOf(InstanceOfAssertFactories.MAP)
        .containsOnlyKeys("wins", "losses", "matches");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.headToHead.matches[0]")
        .asInstanceOf(InstanceOfAssertFactories.MAP)
        .containsOnlyKeys("matchId", "playedAt", "sets", "won");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.headToHead.matches[0].sets[0]")
        .asInstanceOf(InstanceOfAssertFactories.MAP)
        .containsOnlyKeys("games1", "games2", "tiebreak1", "tiebreak2", "matchTiebreak");
  }

  @Test
  void player_showsTheProfileAndTheRating() {
    String district =
        jdbc.queryForObject(
            "SELECT d.name FROM districts d JOIN player_profiles p ON p.district_id = d.id "
                + "WHERE p.user_id = ?",
            String.class,
            mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).bodyJson().extractingPath("$.id").isEqualTo((int) mariaId);
    assertThat(response).bodyJson().extractingPath("$.displayName").isEqualTo("Maria");
    assertThat(response).bodyJson().extractingPath("$.ntrp").isEqualTo(3.5);
    assertThat(response).bodyJson().extractingPath("$.districtName").isEqualTo(district);
    assertThat(response).bodyJson().extractingPath("$.reliability").isEqualTo(100);
    assertThat(response).bodyJson().extractingPath("$.rating").isNotNull();
    assertThat(response).bodyJson().extractingPath("$.ratedMatches").isEqualTo(0);
  }

  @Test
  void player_withFewRatedMatches_isProvisional() {
    assertThat(get(ivan, "/api/players/" + mariaId))
        .bodyJson()
        .extractingPath("$.provisional")
        .isEqualTo(true);
  }

  @Test
  void player_afterThreeRatedMatches_isNoLongerProvisional() {
    jdbc.update("UPDATE ratings SET rated_matches = 3 WHERE user_id = ?", mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).bodyJson().extractingPath("$.provisional").isEqualTo(false);
    assertThat(response).bodyJson().extractingPath("$.ratedMatches").isEqualTo(3);
  }

  @Test
  void player_whileProvisional_hasNoLevelProgress() {
    assertThat(get(ivan, "/api/players/" + mariaId))
        .bodyJson()
        .extractingPath("$.levelProgress")
        .isNull();
  }

  @Test
  void player_afterThreeRatedMatches_showsTheLevelProgress() {
    jdbc.update("UPDATE ratings SET rated_matches = 3, rating = 1755 WHERE user_id = ?", mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).bodyJson().extractingPath("$.levelProgress.level").isEqualTo(4.0);
    assertThat(response).bodyJson().extractingPath("$.levelProgress.nextLevel").isEqualTo(4.5);
    assertThat(response).bodyJson().extractingPath("$.levelProgress.percent").isEqualTo(70);
  }

  @Test
  void player_unknownId_returnsNotFound() {
    assertThat(get(ivan, "/api/players/" + UNKNOWN_PLAYER)).hasStatus(404);
  }

  @Test
  void player_withoutAProfile_returnsNotFound() {
    String token = new AuthTestSupport(mvc).registerAndLogin("sam@example.com", "Sam");
    long samId = fixture.userId(token);

    assertThat(get(ivan, "/api/players/" + samId)).hasStatus(404);
  }

  @Test
  void player_theCallerThemself_hasNoHeadToHead() {
    seedFor(ivanId, mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + ivanId);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan");
    assertThat(response).bodyJson().extractingPath("$.headToHead").isNull();
  }

  @Test
  void player_withoutAnyMatchTogether_hasAnEmptyHeadToHead() {
    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response).bodyJson().extractingPath("$.headToHead.wins").isEqualTo(0);
    assertThat(response).bodyJson().extractingPath("$.headToHead.losses").isEqualTo(0);
    assertThat(response).bodyJson().extractingPath("$.headToHead.matches").asArray().isEmpty();
  }

  private void seedFor(long side1, long side2) {
    MatchSeed.Played played =
        new MatchSeed.Played(
            "CONFIRMED", Instant.parse("2026-12-01T10:00:00Z"), 1, List.of("6-4", "6-3"));
    new MatchSeed(jdbc).singles(played, side1, side2);
  }

  @Test
  void player_unagreedMatches_countsVoidedOnesOnEitherSideAndNoOthers() {
    var seed = new MatchSeed(jdbc);
    Instant played = Instant.now().minusSeconds(3600);
    var voided = new MatchSeed.Played("VOIDED", played, 1, List.of("6-4", "6-3"));
    seed.singles(voided, ivanId, mariaId);
    seed.doubles(voided, List.of(petarId, mariaId), List.of(danaId, ivanId));
    for (String status : List.of("CONFIRMED", "RESOLVED", "DISPUTED", "AWAITING_CONFIRMATION")) {
      seed.singles(new MatchSeed.Played(status, played, 1, List.of("6-4", "6-3")), ivanId, mariaId);
    }

    assertThat(get(ivan, "/api/players/" + mariaId))
        .bodyJson()
        .extractingPath("$.unagreedMatches")
        .isEqualTo(2);
    assertThat(get(ivan, "/api/players/" + petarId))
        .bodyJson()
        .extractingPath("$.unagreedMatches")
        .isEqualTo(1);
  }

  @Test
  void player_unagreedMatches_isZeroForANewPlayer() {
    assertThat(get(ivan, "/api/players/" + danaId))
        .bodyJson()
        .extractingPath("$.unagreedMatches")
        .isEqualTo(0);
  }
}
