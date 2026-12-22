package bg.deuce.player.web;

import static bg.deuce.match.web.ResultFixture.STRAIGHT_SETS;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class MyGamesControllerTest extends PlayerApiTestBase {

  private static final String UPCOMING = "/api/me/games";
  private static final String PAST = "/api/me/games?when=past";
  private static final Duration JUST_STARTED = Duration.ofMinutes(30);
  private static final Duration ENDED = Duration.ofHours(3);
  private static final Duration TOO_OLD_FOR_A_RESULT = Duration.ofDays(8);

  @Test
  void myGames_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri(UPCOMING).exchange()).hasStatus(401);
  }

  @Test
  void myGames_withoutGames_returnsAnEmptyPage() {
    MvcTestResult response = get(ivan, UPCOMING);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.items").asArray().isEmpty();
    assertThat(response).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
  }

  @Test
  void myGames_splitsUpcomingFromPastWhereTheGameEnds() {
    long ended = fixture.startedGame(ivan, "SINGLES", ENDED, maria);
    long stillOn = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, petar);
    long ahead = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-2), dana);

    assertThat(idsOf(get(ivan, UPCOMING))).containsExactly(stillOn, ahead);
    assertThat(idsOf(get(ivan, PAST))).containsExactly(ended);
  }

  @Test
  void myGames_upcomingComesSoonestFirstAndPastNewestFirst() {
    long later = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-5), maria);
    long sooner = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-2), petar);
    long older = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(30), maria);
    long newer = fixture.startedGame(ivan, "SINGLES", ENDED, petar);

    assertThat(idsOf(get(ivan, UPCOMING))).containsExactly(sooner, later);
    assertThat(idsOf(get(ivan, PAST))).containsExactly(newer, older);
  }

  @Test
  void myGames_gamesAtTheSameTime_areOrderedById() {
    long first = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);
    long second = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, petar);
    Instant sameStart = Instant.now().minus(JUST_STARTED);
    fixture.moveStart(second, sameStart);
    fixture.moveStart(first, sameStart);

    assertThat(idsOf(get(ivan, UPCOMING))).containsExactly(first, second);
  }

  @Test
  void myGames_leavesOutCancelledGamesAndGamesTheCallerLeft() {
    long cancelled = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-2), maria);
    long left = fixture.startedGame(petar, "SINGLES", Duration.ofHours(-3), ivan);
    long kept = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-4), maria);
    jdbc.update("UPDATE game_posts SET status = 'CANCELLED' WHERE id = ?", cancelled);
    jdbc.update(
        "UPDATE game_participants SET left_at = now() WHERE game_post_id = ? AND user_id = ?",
        left,
        ivanId);

    assertThat(idsOf(get(ivan, UPCOMING))).containsExactly(kept);
  }

  @Test
  void myGames_aGameOfAnotherPlayer_isNotListed() {
    fixture.startedGame(maria, "SINGLES", Duration.ofHours(-2), petar);

    assertThat(idsOf(get(ivan, UPCOMING))).isEmpty();
  }

  @Test
  void myGames_pages_andTellsWhetherThereIsAnotherPage() {
    long first = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-1), maria);
    long second = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-2), maria);
    long third = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-3), maria);

    MvcTestResult page0 = get(ivan, UPCOMING + "?size=2");
    MvcTestResult page1 = get(ivan, UPCOMING + "?size=2&page=1");

    assertThat(idsOf(page0)).containsExactly(first, second);
    assertThat(page0).bodyJson().extractingPath("$.hasNext").isEqualTo(true);
    assertThat(idsOf(page1)).containsExactly(third);
    assertThat(page1).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
    assertThat(page1).bodyJson().extractingPath("$.page").isEqualTo(1);
    assertThat(page1).bodyJson().extractingPath("$.size").isEqualTo(2);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "?when=someday",
        "?when=",
        "?page=-1",
        "?page=abc",
        "?size=0",
        "?size=51",
        "?size=abc"
      })
  void myGames_badQuery_returnsBadRequest(String query) {
    assertThat(get(ivan, UPCOMING + query)).hasStatus(400);
  }

  @Test
  void myGames_biggestAllowedSize_isAccepted() {
    assertThat(get(ivan, UPCOMING + "?size=50")).hasStatusOk();
  }

  @Test
  void myGames_period_isReadInAnyLetterCase() {
    long ended = fixture.startedGame(ivan, "SINGLES", ENDED, maria);

    assertThat(idsOf(get(ivan, "/api/me/games?when=PAST"))).containsExactly(ended);
    assertThat(idsOf(get(ivan, "/api/me/games?when=upcoming"))).isEmpty();
  }

  @Test
  void myGames_hosting_isTrueOnlyForTheAuthor() {
    fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);

    assertThat(get(ivan, UPCOMING)).bodyJson().extractingPath("$.items[0].hosting").isEqualTo(true);
    assertThat(get(maria, UPCOMING))
        .bodyJson()
        .extractingPath("$.items[0].hosting")
        .isEqualTo(false);
  }

  @Test
  void myGames_players_areTheOthersWithoutTheCaller() {
    fixture.startedGame(ivan, "DOUBLES", Duration.ofHours(-2), maria, petar);

    MvcTestResult response = get(maria, UPCOMING);

    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[0].players[*].displayName")
        .asArray()
        .containsExactly("Ivan", "Petar");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[0].players[0].userId")
        .isEqualTo((int) ivanId);
  }

  @Test
  void myGames_capacityAndFreeSpots_followTheFormatAndThePlayers() {
    fixture.startedGame(ivan, "DOUBLES", Duration.ofHours(-2), maria, petar);

    MvcTestResult response = get(ivan, UPCOMING);

    assertThat(response).bodyJson().extractingPath("$.items[0].capacity").isEqualTo(4);
    assertThat(response).bodyJson().extractingPath("$.items[0].freeSpots").isEqualTo(1);
    assertThat(response).bodyJson().extractingPath("$.items[0].format").isEqualTo("DOUBLES");
    assertThat(response).bodyJson().extractingPath("$.items[0].status").isEqualTo("OPEN");
  }

  @Test
  void myGames_carriesTheClubAndTheTimes() {
    long game = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);
    String clubName =
        jdbc.queryForObject(
            "SELECT c.name FROM clubs c JOIN game_posts g ON g.club_id = c.id WHERE g.id = ?",
            String.class,
            game);

    MvcTestResult response = get(ivan, UPCOMING);

    assertThat(response).bodyJson().extractingPath("$.items[0].clubName").isEqualTo(clubName);
    assertThat(response).bodyJson().extractingPath("$.items[0].clubId").isNotNull();
    assertThat(response).bodyJson().extractingPath("$.items[0].courtBooked").isEqualTo(false);
    assertThat(response).bodyJson().extractingPath("$.items[0].startsAt").isNotNull();
    assertThat(response).bodyJson().extractingPath("$.items[0].endsAt").isNotNull();
  }

  @Test
  void myGames_matchId_isNullUntilAResultIsEntered() {
    long game = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);

    assertThat(get(ivan, UPCOMING)).bodyJson().extractingPath("$.items[0].matchId").isNull();

    long match = matchIdOf(fixture.enterResult(maria, game, "null", STRAIGHT_SETS));

    assertThat(get(ivan, UPCOMING))
        .bodyJson()
        .extractingPath("$.items[0].matchId")
        .isEqualTo((int) match);
  }

  @Test
  void myGames_matchIds_comeForEveryGameOfThePage() {
    long withResult = fixture.startedGame(ivan, "SINGLES", ENDED, maria);
    long without = fixture.startedGame(ivan, "SINGLES", Duration.ofHours(5), petar);
    long match = matchIdOf(fixture.enterResult(ivan, withResult, "null", STRAIGHT_SETS));

    MvcTestResult response = get(ivan, PAST);

    assertThat(idsOf(response)).containsExactly(withResult, without);
    assertThat(response).bodyJson().extractingPath("$.items[0].matchId").isEqualTo((int) match);
    assertThat(response).bodyJson().extractingPath("$.items[1].matchId").isNull();
  }

  @Test
  void canEnterResult_afterTheStartWithEnoughPlayers_isTrue() {
    fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);

    assertThat(canEnterResult(ivan, UPCOMING)).isTrue();
    assertThat(canEnterResult(maria, UPCOMING)).isTrue();
  }

  @Test
  void canEnterResult_afterTheGameEndedWithinTheWindow_isTrue() {
    fixture.startedGame(ivan, "SINGLES", ENDED, maria);

    assertThat(canEnterResult(ivan, PAST)).isTrue();
  }

  @Test
  void canEnterResult_beforeTheStart_isFalse() {
    fixture.startedGame(ivan, "SINGLES", Duration.ofHours(-2), maria);

    assertThat(canEnterResult(ivan, UPCOMING)).isFalse();
  }

  @Test
  void canEnterResult_afterTheWindow_isFalse() {
    fixture.startedGame(ivan, "SINGLES", TOO_OLD_FOR_A_RESULT, maria);

    assertThat(canEnterResult(ivan, PAST)).isFalse();
  }

  @Test
  void canEnterResult_withAMissingPlayer_isFalse() {
    fixture.startedGame(ivan, "DOUBLES", JUST_STARTED, maria, petar);

    assertThat(canEnterResult(ivan, UPCOMING)).isFalse();
  }

  @Test
  void canEnterResult_whenAResultExists_isFalse() {
    long game = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);
    fixture.enterResult(maria, game, "null", STRAIGHT_SETS);

    assertThat(canEnterResult(ivan, UPCOMING)).isFalse();
  }

  @Test
  void canEnterResult_agreesWithTheResultEndpoint() {
    long game = fixture.startedGame(ivan, "SINGLES", JUST_STARTED, maria);

    boolean listed = canEnterResult(ivan, UPCOMING);
    MvcTestResult entered = fixture.enterResult(ivan, game, "null", STRAIGHT_SETS);

    assertThat(listed).isTrue();
    assertThat(entered).hasStatus(201);
  }

  private boolean canEnterResult(String token, String uri) {
    return (boolean)
        assertThat(get(token, uri)).bodyJson().extractingPath("$.items[0].canEnterResult").actual();
  }

  private static long matchIdOf(MvcTestResult result) {
    assertThat(result).hasStatus(201);
    return ((Number) assertThat(result).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  private static List<Long> idsOf(MvcTestResult response) {
    assertThat(response).hasStatusOk();
    List<?> ids =
        (List<?>) assertThat(response).bodyJson().extractingPath("$.items[*].id").actual();
    return ids.stream().map(id -> ((Number) id).longValue()).toList();
  }
}
