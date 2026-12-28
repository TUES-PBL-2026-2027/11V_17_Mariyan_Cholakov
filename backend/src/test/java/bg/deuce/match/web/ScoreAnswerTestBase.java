package bg.deuce.match.web;

import static bg.deuce.match.web.ResultFixture.STRAIGHT_SETS;
import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.common.MatchConfirmedEvent;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * A group with an admin, four players, a member who plays nothing and an outsider, and calls for
 * answering a score. Subclasses carry the Spring test annotations.
 */
abstract class ScoreAnswerTestBase {

  static final String PROPOSAL_SIDE2_WINS =
      "[{\"games1\": 2, \"games2\": 6}, {\"games1\": 3, \"games2\": 6}]";
  static final String WRONG_SCORE_WITH_PROPOSAL =
      "{\"reason\": \"WRONG_SCORE\", \"comment\": \"We played it the other way\","
          + " \"proposedSets\": "
          + PROPOSAL_SIDE2_WINS
          + "}";
  static final String DIDNT_PLAY = "{\"reason\": \"DIDNT_PLAY\"}";

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired ApplicationEvents events;
  ResultFixture fixture;

  String admin;
  String ivan;
  String maria;
  String petar;
  String dana;
  String member;
  String outsider;
  long group;

  @BeforeEach
  void setUpGroup() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    admin = auth.registerPlayer("admin@example.com", "Admin", district);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    dana = auth.registerPlayer("dana@example.com", "Dana", district);
    member = auth.registerPlayer("member@example.com", "Member", district);
    outsider = auth.registerPlayer("outsider@example.com", "Outsider", district);
    group = fixture.createGroup(admin);
    for (String token : List.of(ivan, maria, petar, dana, member)) {
      fixture.joinGroup(token, group);
    }
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  /** Ivan enters a result against Maria for a game of the given group (or none), side 1 wins. */
  long singlesMatch(Long groupId) {
    return matchEnteredBy(ivan, maria, groupId);
  }

  long matchEnteredBy(String enterer, String opponent, Long groupId) {
    long game = fixture.startedGame(enterer, "SINGLES", Duration.ofHours(2), opponent);
    if (groupId != null) {
      jdbc.update("UPDATE game_posts SET group_id = ? WHERE id = ?", groupId, game);
    }
    MvcTestResult entered = fixture.enterResult(enterer, game, "null", STRAIGHT_SETS);
    assertThat(entered).hasStatus(201);
    return ResultFixture.idOf(entered);
  }

  /** Ivan and his partner Petar against Maria and Dana, in no group; Ivan enters the result. */
  long doublesMatch() {
    long game = fixture.startedGame(ivan, "DOUBLES", Duration.ofHours(2), maria, petar, dana);
    var partner = String.valueOf(fixture.userId(petar));
    MvcTestResult entered = fixture.enterResult(ivan, game, partner, STRAIGHT_SETS);
    assertThat(entered).hasStatus(201);
    return ResultFixture.idOf(entered);
  }

  long disputedGroupMatch() {
    long match = singlesMatch(group);
    assertThat(dispute(maria, match, WRONG_SCORE_WITH_PROPOSAL)).hasStatusOk();
    return match;
  }

  MvcTestResult confirm(String token, long matchId) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/confirm", null);
  }

  MvcTestResult dispute(String token, long matchId, String json) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute", json);
  }

  MvcTestResult accept(String token, long matchId) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute/accept", null);
  }

  MvcTestResult reject(String token, long matchId) {
    return fixture.send("POST", token, "/api/matches/" + matchId + "/dispute/reject", null);
  }

  String statusOf(long matchId) {
    return jdbc.queryForObject("SELECT status FROM matches WHERE id = ?", String.class, matchId);
  }

  Instant confirmedAtOf(long matchId) {
    return jdbc.queryForObject(
            "SELECT confirmed_at FROM matches WHERE id = ?", Timestamp.class, matchId)
        .toInstant();
  }

  List<MatchConfirmedEvent> confirmedEvents() {
    return events.stream(MatchConfirmedEvent.class).toList();
  }
}
