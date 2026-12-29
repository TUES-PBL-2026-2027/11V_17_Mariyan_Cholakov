package bg.deuce.tournament.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.match.web.ResultFixture;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Creating, listing, entering, drawing and deleting, and who may do each. */
class TournamentControllerTest extends TournamentApiTestBase {

  @Test
  void create_byAdmin_returnsAnOpenTournament() {
    MvcTestResult created = create(admin, "ROUND_ROBIN");

    assertThat(created).hasStatus(201);
    assertThat(created).bodyJson().extractingPath("$.status").isEqualTo("OPEN");
    assertThat(created).bodyJson().extractingPath("$.canManage").isEqualTo(true);
    assertThat(created).bodyJson().extractingPath("$.canEnter").isEqualTo(true);
    assertThat(created).bodyJson().extractingPath("$.winner").isNull();
  }

  @Test
  void create_byMember_isForbiddenAndByOutsiderNotFound() {
    addPlayers(1);
    String outsider = outsider();

    assertThat(create(players.getFirst(), "ROUND_ROBIN")).hasStatus(403);
    assertThat(create(outsider, "ROUND_ROBIN")).hasStatus(404);
  }

  @Test
  void create_withoutNameOrFormat_isBadRequest() {
    String uri = "/api/groups/" + group + "/tournaments";

    assertThat(send("POST", admin, uri, "{\"name\": \" \", \"startsOn\": \"2027-05-15\"}"))
        .hasStatus(400);
  }

  @Test
  void create_startingFromTodayUpToAYearAhead_isAllowed() {
    LocalDate today = LocalDate.now(ZONE);

    assertThat(create(admin, "ROUND_ROBIN", today)).hasStatus(201);
    assertThat(create(admin, "ROUND_ROBIN", today.plusDays(365))).hasStatus(201);
  }

  @Test
  void create_startingInThePastOrMoreThanAYearAhead_isBadRequest() {
    LocalDate today = LocalDate.now(ZONE);

    assertThat(create(admin, "ROUND_ROBIN", today.minusDays(1))).hasStatus(400);
    assertThat(create(admin, "ROUND_ROBIN", today.plusDays(366))).hasStatus(400);
    assertThat(create(admin, "ROUND_ROBIN", LocalDate.of(300_000, 1, 1))).hasStatus(400);
  }

  @Test
  void create_withANulCharacterInTheName_isBadRequest() {
    MvcTestResult created =
        send(
            "POST",
            admin,
            "/api/groups/" + group + "/tournaments",
            "{\"name\": \"Cup\\u0000\", \"format\": \"ROUND_ROBIN\", \"startsOn\": \"%s\"}"
                .formatted(DAY));

    assertThat(created).hasStatus(400);
  }

  @Test
  void create_withANameThatDoesNotShow_isBadRequest() {
    MvcTestResult created =
        send(
            "POST",
            admin,
            "/api/groups/" + group + "/tournaments",
            "{\"name\": \"\\u200b\", \"format\": \"ROUND_ROBIN\", \"startsOn\": \"%s\"}"
                .formatted(DAY));

    assertThat(created).hasStatus(400);
  }

  @Test
  void draw_withANewDay_movesTheTournamentThere() {
    long tournament = entered("ROUND_ROBIN", 3);
    LocalDate later = DAY.plusDays(7);

    assertThat(drawOn(tournament, later, "10:00")).hasStatusOk();

    assertThat(send("GET", admin, "/api/tournaments/" + tournament, null))
        .bodyJson()
        .extractingPath("$.startsOn")
        .isEqualTo(later.toString());
    assertThat(
            jdbc.queryForObject(
                "SELECT min(starts_at) FROM tournament_matches", java.sql.Timestamp.class))
        .isEqualTo(java.sql.Timestamp.from(later.atTime(10, 0).atZone(ZONE).toInstant()));
  }

  @Test
  void draw_withTheFirstMatchInThePast_isConflictAndDrawsNothing() {
    long tournament = entered("ROUND_ROBIN", 3);

    assertThat(drawOn(tournament, LocalDate.now(ZONE).minusDays(1), "10:00"))
        .hasStatus(409)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("The first match would start in the past");
    assertThat(statusOf(tournament)).isEqualTo("OPEN");
    assertThat(
            jdbc.queryForObject(
                "SELECT starts_on FROM tournaments WHERE id = ?", LocalDate.class, tournament))
        .isEqualTo(DAY);
  }

  @Test
  void draw_onADayThatHasPassedSinceCreation_isConflict() {
    long tournament = entered("ROUND_ROBIN", 3);
    jdbc.update("UPDATE tournaments SET starts_on = current_date - 2 WHERE id = ?", tournament);

    assertThat(draw(admin, tournament, 1)).hasStatus(409);
    assertThat(statusOf(tournament)).isEqualTo("OPEN");
  }

  @Test
  void draw_withAnAbsurdlyDistantDay_isBadRequest() {
    long tournament = entered("ROUND_ROBIN", 3);

    assertThat(drawOn(tournament, LocalDate.of(300_000, 1, 1), "10:00")).hasStatus(400);
    assertThat(drawOn(tournament, LocalDate.of(999_999_999, 12, 31), "10:00")).hasStatus(400);
    assertThat(statusOf(tournament)).isEqualTo("OPEN");
  }

  private MvcTestResult drawOn(long tournament, LocalDate startsOn, String firstMatchAt) {
    return send(
        "POST",
        admin,
        "/api/tournaments/" + tournament + "/draw",
        "{\"courts\": 1, \"firstMatchAt\": \"%s\", \"matchMinutes\": 90, \"startsOn\": \"%s\"}"
            .formatted(firstMatchAt, startsOn));
  }

  @Test
  void outsider_getsNotFoundEverywhere() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    String outsider = outsider();
    String uri = "/api/tournaments/" + tournament;
    long match = matchAt(tournament, 1, 2);

    assertThat(send("GET", outsider, uri, null)).hasStatus(404);
    assertThat(send("GET", outsider, uri + "/bracket", null)).hasStatus(404);
    assertThat(send("GET", outsider, "/api/groups/" + group + "/tournaments", null)).hasStatus(404);
    assertThat(enter(outsider, tournament)).hasStatus(404);
    assertThat(send("DELETE", outsider, uri, null)).hasStatus(404);
    assertThat(result(outsider, tournament, match, STRAIGHT_SETS)).hasStatus(404);
  }

  @Test
  void ofMatch_forThoseWhoSeeTheTournament_namesIt() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    String entrant = playerOf(match, 1);
    long matchId = ResultFixture.idOf(result(entrant, tournament, match, STRAIGHT_SETS));
    String uri = "/api/matches/" + matchId + "/tournament";
    assertThat(send("DELETE", entrant, "/api/groups/" + group + "/members/" + id(entrant), null))
        .hasStatus(204);

    // The entrant has left the group by now; the admin is a member who did not enter.
    for (String token : List.of(entrant, admin)) {
      MvcTestResult found = send("GET", token, uri, null);
      assertThat(found).hasStatusOk();
      assertThat(found).bodyJson().extractingPath("$.id").isEqualTo((int) tournament);
      assertThat(found).bodyJson().extractingPath("$.name").isEqualTo("Spring Cup");
    }
    assertThat(send("GET", outsider(), uri, null)).hasStatus(404);
  }

  @Test
  void ofMatch_thatIsInNoTournament_isNotFound() {
    addPlayers(2);
    long past =
        ResultFixture.idOf(
            fixture.enterPastResult(
                admin,
                group,
                "SINGLES",
                Instant.now().minus(Duration.ofDays(1)),
                "[" + id(players.getFirst()) + "]",
                "[" + id(players.getLast()) + "]"));

    assertThat(send("GET", admin, "/api/matches/" + past + "/tournament", null)).hasStatus(404);
  }

  @Test
  void details_canDelete_isForAnAdminWhileNothingIsPlayed() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);

    assertFlag(admin, tournament, "canDelete", true);
    assertFlag(players.getFirst(), tournament, "canDelete", false);
    assertThat(result(playerOf(match, 1), tournament, match, STRAIGHT_SETS)).hasStatus(201);
    assertFlag(admin, tournament, "canDelete", false);
  }

  @Test
  void details_canDelete_isGoneAfterAWalkover() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    assertThat(walkover(tournament, match, columnOf(match, "player1_id", Long.class)))
        .hasStatusOk();

    assertFlag(admin, tournament, "canDelete", false);
  }

  @Test
  void details_full_onlyWhileOpenAndAtTheMaximum() {
    long tournament = entered("ROUND_ROBIN", 7);
    assertFlag(admin, tournament, "full", false);
    addOne();
    assertThat(enter(players.getLast(), tournament)).hasStatusOk();

    assertFlag(admin, tournament, "full", true);
    assertThat(draw(admin, tournament, 2)).hasStatusOk();
    assertFlag(admin, tournament, "full", false);
  }

  @Test
  void bracket_canOpenScore_followsWhoMayReadTheMatch() {
    long tournament = drawn("ROUND_ROBIN", 4);
    long match = matchAt(tournament, 1, 1);
    String player = playerOf(match, 1);
    String other = playerOf(matchAt(tournament, 1, 2), 1);
    String path = "$.rounds[0].matches[0].canOpenScore";
    String uri = "/api/tournaments/" + tournament + "/bracket";
    assertThat(send("GET", player, uri, null)).bodyJson().extractingPath(path).isEqualTo(false);
    assertThat(result(player, tournament, match, STRAIGHT_SETS)).hasStatus(201);
    for (String reader : List.of(player, other)) {
      assertThat(send("GET", reader, uri, null)).bodyJson().extractingPath(path).isEqualTo(true);
    }

    // Outside the group they keep the bracket, but only their own matches.
    for (String leaver : List.of(player, other)) {
      assertThat(send("DELETE", leaver, "/api/groups/" + group + "/members/" + id(leaver), null))
          .hasStatus(204);
    }

    assertThat(send("GET", player, uri, null)).bodyJson().extractingPath(path).isEqualTo(true);
    assertThat(send("GET", other, uri, null)).bodyJson().extractingPath(path).isEqualTo(false);
  }

  private void assertFlag(String token, long tournament, String flag, boolean expected) {
    assertThat(send("GET", token, "/api/tournaments/" + tournament, null))
        .bodyJson()
        .extractingPath("$." + flag)
        .isEqualTo(expected);
  }

  @Test
  void member_mayNotManage() {
    long tournament = drawn("SINGLE_ELIMINATION", 3);
    String member = players.getFirst();
    long match = matchAt(tournament, 1, 2);

    assertThat(draw(member, tournament, 2)).hasStatus(403);
    assertThat(send("DELETE", member, "/api/tournaments/" + tournament, null)).hasStatus(403);
    assertThat(onMatch(member, tournament, match, "walkover", "{\"winnerId\": 1}")).hasStatus(403);
    assertThat(onMatch(member, tournament, match, "confirm", null)).hasStatus(403);
  }

  @Test
  void enterAndWithdraw_whileOpen() {
    long tournament = entered("SINGLE_ELIMINATION", 3);
    String uri = "/api/tournaments/" + tournament + "/entries";
    String first = players.getFirst();

    assertThat(enter(first, tournament)).hasStatus(409);
    assertThat(send("DELETE", first, uri, null))
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$.entrantCount")
        .isEqualTo(2);
    assertThat(send("DELETE", first, uri, null)).hasStatus(409);
    assertThat(draw(admin, tournament, 1)).hasStatus(409);
  }

  @Test
  void enter_withoutAProfile_isNotFound() {
    String newcomer = new AuthTestSupport(mvc).registerAndLogin("new@example.com", "Newcomer");
    fixture.joinGroup(newcomer, group);
    long tournament = ResultFixture.idOf(create(admin, "ROUND_ROBIN"));

    assertThat(enter(newcomer, tournament)).hasStatus(404);
  }

  @Test
  void enter_fullRoundRobin_isConflict() {
    long tournament = entered("ROUND_ROBIN", 8);
    addOne();

    assertThat(enter(players.getLast(), tournament)).hasStatus(409);
  }

  @Test
  void draw_seedsByRatingAndListsInThatOrder() {
    long tournament = entered("SINGLE_ELIMINATION", 3);
    jdbc.update("UPDATE ratings SET rating = 2500 WHERE user_id = ?", id(players.get(2)));
    assertThat(draw(admin, tournament, 1)).hasStatusOk();

    MvcTestResult details = send("GET", admin, "/api/tournaments/" + tournament, null);

    assertThat(details)
        .bodyJson()
        .extractingPath("$.entrants[*].displayName")
        .asArray()
        .containsExactly("Player 3", "Player 1", "Player 2");
    assertThat(enter(players.getFirst(), tournament)).hasStatus(409);
  }

  @Test
  void draw_badSettings_isBadRequest() {
    long tournament = entered("SINGLE_ELIMINATION", 3);

    assertThat(draw(admin, tournament, 9)).hasStatus(400);
    assertThat(statusOf(tournament)).isEqualTo("OPEN");
  }

  @Test
  void draw_twoAdminsAtTheSameTime_drawsOnce() throws InterruptedException, ExecutionException {
    long tournament = entered("ROUND_ROBIN", 4);
    String second = players.getFirst();
    assertThat(
            send(
                "PATCH",
                admin,
                "/api/groups/" + group + "/members/" + id(second),
                "{\"role\": \"ADMIN\"}"))
        .hasStatusOk();
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      List<Future<Integer>> results = new ArrayList<>();
      for (String token : List.of(admin, second)) {
        results.add(
            pool.submit(() -> {
              start.await();
              return draw(token, tournament, 2).getResponse().getStatus();
            }));
      }
      start.countDown();

      assertThat(List.of(results.get(0).get(), results.get(1).get()))
          .containsExactlyInAnyOrder(200, 409);
      assertThat(jdbc.queryForObject("SELECT count(*) FROM tournament_matches", Integer.class))
          .isEqualTo(6);
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void delete_allowedUntilAScoreWaits() {
    long tournament = drawn("ROUND_ROBIN", 3);
    String uri = "/api/tournaments/" + tournament;
    long match = matchAt(tournament, 1, 1);
    assertThat(result(playerOf(match, 1), tournament, match, STRAIGHT_SETS)).hasStatus(201);

    assertThat(send("DELETE", admin, uri, null)).hasStatus(409);

    long matchId = columnOf(match, "match_id", Long.class);
    assertThat(
            send(
                "POST",
                playerOf(match, 2),
                "/api/matches/" + matchId + "/dispute",
                "{\"reason\": \"DIDNT_PLAY\"}"))
        .hasStatusOk();
    assertThat(send("DELETE", admin, uri, null)).hasStatus(204);
    assertThat(send("GET", admin, uri, null)).hasStatus(404);
  }

  @Test
  void leavingTheGroup_changesNothingForAnEntrant() {
    long tournament = drawn("ROUND_ROBIN", 3);
    long match = matchAt(tournament, 1, 1);
    String leaver = playerOf(match, 1);
    assertThat(send("DELETE", leaver, "/api/groups/" + group + "/members/" + id(leaver), null))
        .hasStatus(204);

    assertThat(send("GET", leaver, "/api/tournaments/" + tournament, null)).hasStatusOk();
    assertThat(result(leaver, tournament, match, STRAIGHT_SETS)).hasStatus(201);
  }

  @Test
  void deletingTheGroup_removesOpenTournamentsAndLeavesRunningOnesToTheirEntrants() {
    long running = drawn("ROUND_ROBIN", 3);
    long open = ResultFixture.idOf(create(admin, "ROUND_ROBIN"));

    assertThat(send("DELETE", admin, "/api/groups/" + group, null)).hasStatus(204);

    String player = players.getFirst();
    assertThat(send("GET", player, "/api/tournaments/" + open, null)).hasStatus(404);
    assertThat(send("GET", admin, "/api/tournaments/" + running, null)).hasStatus(404);
    assertThat(send("GET", player, "/api/tournaments/" + running, null))
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$.canManage")
        .isEqualTo(false);
    for (int round = 1; round <= 3; round++) {
      playSecondWins(running, matchAt(running, round, 1));
    }
    assertThat(statusOf(running)).isEqualTo("FINISHED");
  }

  private void addOne() {
    String token = new AuthTestSupport(mvc).registerPlayer("late@example.com", "Late", district);
    fixture.joinGroup(token, group);
    players.add(token);
  }

  private String outsider() {
    return new AuthTestSupport(mvc).registerPlayer("out@example.com", "Out", district);
  }
}
