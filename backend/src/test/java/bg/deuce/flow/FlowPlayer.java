package bg.deuce.flow;

import static bg.deuce.flow.FlowResponses.column;
import static bg.deuce.flow.FlowResponses.decimal;
import static bg.deuce.flow.FlowResponses.number;
import static bg.deuce.flow.FlowResponses.numbers;
import static bg.deuce.flow.FlowResponses.text;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** One signed-in player and the things they do in the app. */
final class FlowPlayer {

  private static final String STRAIGHT_SETS_WIN =
      "[{\"games1\": 6, \"games2\": 4}, {\"games1\": 6, \"games2\": 3}]";

  // Written from the enterer's side, like every score, so this says the enterer lost.
  private static final String STRAIGHT_SETS_LOSS =
      "[{\"games1\": 4, \"games2\": 6}, {\"games1\": 3, \"games2\": 6}]";

  private static final String NTRP = "3.5";
  private static final int BIRTH_YEAR = 1990;

  private final FlowApi api;
  private final String token;
  private final long id;

  FlowPlayer(FlowApi api, String token, long id) {
    this.api = api;
    this.token = token;
    this.id = id;
  }

  long id() {
    return id;
  }

  void fillInProfile(long districtId) {
    api.put(
        token,
        "/api/me/profile",
        "{\"ntrp\": %s, \"birthYear\": %d, \"districtId\": %d}"
            .formatted(NTRP, BIRTH_YEAR, districtId));
  }

  /** Posts a singles game; a null group makes it public. */
  long postSinglesGame(Venue venue, Long groupId) {
    return number(api.create(token, FlowApi.GAMES, api.singlesGame(venue, groupId)), "$.id");
  }

  /** The id of the one game the feed offers. */
  long onlyGameInFeed() {
    List<Long> ids = numbers(api.get(token, FlowApi.GAMES), "$.items[*].id");
    assertThat(ids).hasSize(1);
    return ids.getFirst();
  }

  void join(long gameId) {
    api.post(token, gameUri(gameId) + "/join");
  }

  /** Enters a straight-sets win of their own and returns the match id. */
  long enterWin(long gameId) {
    String body = "{\"sets\": %s}".formatted(STRAIGHT_SETS_WIN);
    return number(api.create(token, gameUri(gameId) + "/result", body), "$.id");
  }

  void confirm(long matchId) {
    api.post(token, matchUri(matchId) + "/confirm");
  }

  /** Disputes the score, proposing that the enterer in fact lost. */
  void disputeAsActualWinner(long matchId) {
    String body =
        "{\"reason\": \"WRONG_SCORE\", \"proposedSets\": %s}".formatted(STRAIGHT_SETS_LOSS);
    api.post(token, matchUri(matchId) + "/dispute", body);
  }

  void resolveWithProposal(long matchId) {
    api.post(token, matchUri(matchId) + "/resolve", "{\"outcome\": \"USED_PROPOSAL\"}");
  }

  FlowGroup createGroup(String name) {
    MvcTestResult group = api.create(token, "/api/groups", "{\"name\": \"%s\"}".formatted(name));
    return new FlowGroup(number(group, "$.id"), text(group, "$.inviteCode"));
  }

  void joinGroup(FlowGroup group) {
    api.post(token, "/api/groups/join/" + group.inviteCode());
  }

  String statusOfMatch(long matchId) {
    return text(api.get(token, matchUri(matchId)), "$.status");
  }

  double rating() {
    return decimal(api.get(token, playerUri()), "$.rating");
  }

  List<Long> ratedMatchIds() {
    return numbers(api.get(token, playerUri() + "/rating-history"), "$.entries[*].matchId");
  }

  List<Object> notificationKinds() {
    return column(api.get(token, "/api/notifications"), "$.items[*].kind");
  }

  MvcTestResult cityRanking() {
    return api.get(token, "/api/rankings?scope=city");
  }

  private String playerUri() {
    return "/api/players/" + id;
  }

  private static String gameUri(long gameId) {
    return FlowApi.GAMES + "/" + gameId;
  }

  private static String matchUri(long matchId) {
    return "/api/matches/" + matchId;
  }
}
