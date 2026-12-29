package bg.deuce.tournament.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.match.service.AutoConfirmService;
import bg.deuce.match.web.ResultFixture;
import com.jayway.jsonpath.DocumentContext;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Playing drawn tournaments: scores, the ways they start to count, walkovers and moves. */
class TournamentPlayTest extends TournamentApiTestBase {

  @Autowired private AutoConfirmService autoConfirmService;

  @Test
  void elimination_playedToTheEnd_hasAChampion() {
    long tournament = drawn("SINGLE_ELIMINATION", 5);
    long first = matchAt(tournament, 1, 2);
    DocumentContext before = bracket(tournament);
    assertThat(before.<String>read("$.rounds[0].name")).isEqualTo("QUARTERFINALS");
    assertThat(before.<Integer>read("$.rounds[2].matches.length()")).isEqualTo(1);
    assertThat(before.<Object>read("$.standings")).isNull();

    // Seed 5 beats seed 4: the winner is found by id, though they entered the score as side 1.
    playSecondWins(tournament, first);
    long semifinal = matchAt(tournament, 2, 1);
    assertThat(columnOf(semifinal, "player2_id", Long.class)).isEqualTo(id(players.get(4)));
    playSecondWins(tournament, semifinal);
    playSecondWins(tournament, matchAt(tournament, 2, 2));
    long last = matchAt(tournament, 3, 1);
    playSecondWins(tournament, last);

    assertThat(statusOf(tournament)).isEqualTo("FINISHED");
    MvcTestResult details = send("GET", admin, "/api/tournaments/" + tournament, null);
    assertThat(details)
        .bodyJson()
        .extractingPath("$.winner.userId")
        .isEqualTo((int) id(players.get(2)));
    assertThat(send("GET", admin, "/api/groups/" + group + "/tournaments", null))
        .bodyJson()
        .extractingPath("$[0].winner.displayName")
        .isEqualTo("Player 3");
    assertThat(jdbc.queryForObject("SELECT count(*) FROM rating_history", Integer.class))
        .isEqualTo(8);
  }

  @Test
  void roundRobin_playedToTheEnd_takesTheTopOfTheTable() {
    long tournament = drawn("ROUND_ROBIN", 4);
    for (int round = 1; round <= 3; round++) {
      for (int position = 1; position <= 2; position++) {
        playSecondWins(tournament, matchAt(tournament, round, position));
      }
    }

    DocumentContext bracket = bracket(tournament);

    assertThat(statusOf(tournament)).isEqualTo("FINISHED");
    // The second player is always the lower seed, so the last seed wins all three.
    assertThat(bracket.<String>read("$.standings[0].displayName")).isEqualTo("Player 4");
    assertThat(bracket.<Integer>read("$.standings[0].wins")).isEqualTo(3);
    assertThat(bracket.<Integer>read("$.standings[0].setsWon")).isEqualTo(6);
    assertThat(bracket.<Integer>read("$.standings[3].losses")).isEqualTo(3);
    assertThat(bracket.<Integer>read("$.rounds[0].matches[0].sets[0].games2")).isEqualTo(6);
  }

  @Test
  void bracket_pointsEachPlayerAtTheirNextMatch() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    String uri = "/api/tournaments/" + tournament + "/bracket";

    assertThat(send("GET", players.getFirst(), uri, null))
        .bodyJson()
        .extractingPath("$.myNextMatchId")
        .isEqualTo((int) matchAt(tournament, 2, 1));
    assertThat(send("GET", admin, uri, null)).bodyJson().extractingPath("$.myNextMatchId").isNull();
  }

  @Test
  void result_onlyFromItsPlayersAndOnce() {
    long tournament = drawn("SINGLE_ELIMINATION", 5);
    long match = matchAt(tournament, 1, 2);
    long waiting = matchAt(tournament, 2, 1);

    assertThat(result(admin, tournament, match, STRAIGHT_SETS)).hasStatus(403);
    assertThat(result(players.getFirst(), tournament, waiting, STRAIGHT_SETS)).hasStatus(409);
    MvcTestResult entered = result(playerOf(match, 1), tournament, match, STRAIGHT_SETS);

    assertThat(entered).hasStatus(201);
    assertThat(entered).bodyJson().extractingPath("$.source").isEqualTo("TOURNAMENT");
    assertThat(entered).bodyJson().extractingPath("$.groupId").isEqualTo((int) group);
    assertThat(result(playerOf(match, 2), tournament, match, STRAIGHT_SETS)).hasStatus(409);
    assertThat(walkover(tournament, match, columnOf(match, "player1_id", Long.class)))
        .hasStatus(409);
  }

  @Test
  void autoConfirm_movesTheTournamentOn() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    long match = matchAt(tournament, 1, 2);
    assertThat(result(playerOf(match, 2), tournament, match, STRAIGHT_SETS)).hasStatus(201);

    autoConfirmService.confirmDue(Instant.now().plus(Duration.ofHours(49)));

    assertThat(columnOf(match, "winner_id", Long.class)).isEqualTo(id(players.get(2)));
    assertThat(columnOf(matchAt(tournament, 2, 1), "player2_id", Long.class))
        .isEqualTo(id(players.get(2)));
  }

  @Test
  void acceptedDispute_movesTheWinnerOfTheAgreedScoreOn() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    long match = matchAt(tournament, 1, 2);
    String enterer = playerOf(match, 1);
    MvcTestResult entered = result(enterer, tournament, match, STRAIGHT_SETS);
    String uri = "/api/matches/" + ResultFixture.idOf(entered) + "/dispute";
    String proposal =
        "{\"reason\": \"WRONG_SCORE\", \"proposedSets\":"
            + " [{\"games1\": 2, \"games2\": 6}, {\"games1\": 3, \"games2\": 6}]}";
    assertThat(send("POST", playerOf(match, 2), uri, proposal)).hasStatusOk();
    assertThat(columnOf(match, "winner_id", Long.class)).isNull();

    assertThat(send("POST", enterer, uri + "/accept", null)).hasStatusOk();

    assertThat(columnOf(match, "winner_id", Long.class)).isEqualTo(id(players.get(2)));
  }

  @Test
  void voidedMatch_canBeEnteredAgain() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    long match = matchAt(tournament, 1, 2);
    MvcTestResult entered = result(playerOf(match, 1), tournament, match, STRAIGHT_SETS);
    String uri = "/api/matches/" + ResultFixture.idOf(entered) + "/dispute";

    assertThat(send("POST", playerOf(match, 2), uri, "{\"reason\": \"DIDNT_PLAY\"}")).hasStatusOk();

    assertThat(columnOf(match, "match_id", Long.class)).isNull();
    playSecondWins(tournament, match);
    assertThat(columnOf(match, "winner_id", Long.class)).isNotNull();
  }

  @Test
  void organiser_confirmsAWaitingScore() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    assertThat(onMatch(admin, tournament, match, "confirm", null)).hasStatus(409);
    assertThat(result(playerOf(match, 1), tournament, match, STRAIGHT_SETS)).hasStatus(201);
    assertThat(bracket(tournament).<Boolean>read("$.rounds[0].matches[0].canConfirm")).isTrue();

    MvcTestResult confirmed = onMatch(admin, tournament, match, "confirm", null);

    assertThat(confirmed)
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$.rounds[0].matches[0].matchStatus")
        .isEqualTo("CONFIRMED");
    assertThat(columnOf(match, "winner_id", Long.class))
        .isEqualTo(columnOf(match, "player1_id", Long.class));
    assertThat(jdbc.queryForObject("SELECT count(*) FROM rating_history", Integer.class))
        .isEqualTo(2);
    assertThat(onMatch(admin, tournament, match, "confirm", null)).hasStatus(409);
  }

  @Test
  void organiser_maynotConfirmTheirOwnScoreOrADisputedOne() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    String enterer = playerOf(match, 1);
    assertThat(
            send(
                "PATCH",
                admin,
                "/api/groups/" + group + "/members/" + id(enterer),
                "{\"role\": \"ADMIN\"}"))
        .hasStatusOk();
    MvcTestResult entered = result(enterer, tournament, match, STRAIGHT_SETS);

    assertThat(onMatch(enterer, tournament, match, "confirm", null)).hasStatus(403);

    String uri = "/api/matches/" + ResultFixture.idOf(entered) + "/dispute";
    String proposal =
        "{\"reason\": \"WRONG_SCORE\", \"proposedSets\":"
            + " [{\"games1\": 2, \"games2\": 6}, {\"games1\": 3, \"games2\": 6}]}";
    assertThat(send("POST", playerOf(match, 2), uri, proposal)).hasStatusOk();
    assertThat(onMatch(admin, tournament, match, "confirm", null)).hasStatus(409);
  }

  @Test
  void walkover_sendsThePlayerThroughWithoutRatingChange() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    long match = matchAt(tournament, 1, 2);
    long winner = id(players.get(2));

    assertThat(walkover(tournament, match, id(players.getFirst()))).hasStatus(400);
    assertThat(walkover(tournament, match, winner)).hasStatusOk();

    assertThat(columnOf(matchAt(tournament, 2, 1), "player2_id", Long.class)).isEqualTo(winner);
    assertThat(walkover(tournament, match, winner)).hasStatus(409);
    assertThat(walkover(tournament, matchAt(tournament, 2, 1), winner)).hasStatusOk();
    assertThat(statusOf(tournament)).isEqualTo("FINISHED");
    assertThat(jdbc.queryForObject("SELECT count(*) FROM matches", Integer.class)).isZero();
    assertThat(
            send("DELETE", admin, "/api/tournaments/" + tournament, null).getResponse().getStatus())
        .isEqualTo(409);
  }

  @Test
  void move_refusesATakenCourtAndABrokenOrder() {
    long tournament = drawn("SINGLE_ELIMINATION", 5);
    long opener = matchAt(tournament, 1, 2);
    long semifinal = matchAt(tournament, 2, 1);
    long other = matchAt(tournament, 2, 2);
    String openerStart = onDay(10);

    // The opener runs 10:00 to 11:30 Sofia time; the semifinal it feeds cannot start before.
    assertThat(move(tournament, semifinal, "Court 2", openerStart)).hasStatus(409);
    assertThat(move(tournament, opener, "Court 1", onDay(15))).hasStatus(409);
    // Seeds 2 and 3 play no earlier match, so only the court stands in the way.
    assertThat(move(tournament, other, "Court 1", openerStart)).hasStatus(409);
    assertThat(move(tournament, other, "Centre", openerStart))
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$.rounds[1].matches[1].courtLabel")
        .isEqualTo("Centre");
  }

  @Test
  void move_refusesAPlayerInTwoPlacesAtOnce() {
    long tournament = drawn("ROUND_ROBIN", 3);

    String first = onDay(10);

    assertThat(move(tournament, matchAt(tournament, 2, 1), "Court 2", first)).hasStatus(409);
  }

  @Test
  void move_refusesATakenCourtWrittenDifferently() {
    long tournament = drawn("SINGLE_ELIMINATION", 5);

    // Court 1 has the opener then, and no player or feeder stands in the way.
    MvcTestResult moved = move(tournament, matchAt(tournament, 2, 2), " court 1 ", onDay(10));

    assertThat(moved).hasStatus(409);
  }

  @Test
  void move_storesTheLabelWithoutOuterSpaces() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);

    assertThat(move(tournament, match, "  Centre  ", onDay(10))).hasStatusOk();

    assertThat(columnOf(match, "court_label", String.class)).isEqualTo("Centre");
  }

  @Test
  void move_intoThePast_isBadRequest() {
    long tournament = drawn("ROUND_ROBIN", 3);

    assertThat(move(tournament, matchAt(tournament, 1, 1), "Court 1", "2020-05-15T07:00:00Z"))
        .hasStatus(400);
  }

  @Test
  void move_toAnAbsurdlyDistantTime_isBadRequest() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);

    assertThat(move(tournament, match, "Court 1", "+300000-01-01T07:00:00Z")).hasStatus(400);
    assertThat(move(tournament, match, "Court 1", "+1000000000-12-31T23:59:59Z")).hasStatus(400);
  }

  @Test
  void move_toACourtNamedWithANulCharacter_isBadRequest() {
    long tournament = drawn("ROUND_ROBIN", 3);

    assertThat(move(tournament, matchAt(tournament, 1, 1), "Court\\u00001", onDay(10)))
        .hasStatus(400);
  }

  @Test
  void move_toACourtNameThatDoesNotShow_isBadRequest() {
    long tournament = drawn("ROUND_ROBIN", 3);

    assertThat(move(tournament, matchAt(tournament, 1, 1), "\\u00a0", onDay(10))).hasStatus(400);
  }

  @Test
  void move_onlyTheCourtOfAStartedMatch_isAllowed() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    jdbc.update(
        "UPDATE tournament_matches SET starts_at = '2020-05-15T07:00:00Z',"
            + " ends_at = '2020-05-15T08:30:00Z' WHERE id = ?",
        match);

    assertThat(move(tournament, match, "Court 2", "2020-05-15T07:00:00Z")).hasStatusOk();

    assertThat(columnOf(match, "court_label", String.class)).isEqualTo("Court 2");
  }

  @Test
  void move_isNotHeldBackByAWalkedOverMatch() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    long opener = matchAt(tournament, 1, 2);
    assertThat(walkover(tournament, opener, id(players.get(2)))).hasStatusOk();

    // The final now starts while the walked-over match, which had the same winner, was to be on.
    assertThat(move(tournament, matchAt(tournament, 2, 1), "Court 2", onDay(10))).hasStatusOk();
  }

  @Test
  void database_refusesTwoMatchesOnOneCourtAtOnce() {
    long tournament = drawn("ROUND_ROBIN", 3);

    assertThatThrownBy(() ->
            jdbc.update(
                "UPDATE tournament_matches SET starts_at = first.starts_at,"
                    + " ends_at = first.ends_at, court_label = first.court_label"
                    + " FROM tournament_matches first WHERE tournament_matches.id = ?"
                    + " AND first.id = ?",
                matchAt(tournament, 2, 1),
                matchAt(tournament, 1, 1)))
        .isInstanceOf(DataIntegrityViolationException.class)
        .hasMessageContaining("tournament_matches_no_court_clash");
  }

  private MvcTestResult move(long tournament, long match, String court, String startsAt) {
    return send(
        "PUT",
        admin,
        "/api/tournaments/" + tournament + "/matches/" + match + "/slot",
        "{\"courtLabel\": \"%s\", \"startsAt\": \"%s\"}".formatted(court, startsAt));
  }
}
