package bg.deuce.player.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.player.web.MatchSeed.Played;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class HeadToHeadControllerTest extends PlayerApiTestBase {

  private static final Instant START = Instant.parse("2026-12-01T10:00:00Z");
  private static final List<String> STRAIGHT = List.of("6-4", "6-3");
  private static final int MATCHES_SHOWN = 5;

  private MatchSeed seed;

  @BeforeEach
  void setUpSeed() {
    seed = new MatchSeed(jdbc);
  }

  @Test
  void headToHead_winsAndLosses_areCountedFromEachPlayersView() {
    seed.singles(played("CONFIRMED", 1, 1), ivanId, mariaId);
    seed.singles(played("CONFIRMED", 2, 2), mariaId, ivanId);
    seed.singles(played("CONFIRMED", 2, 3), ivanId, mariaId);

    MvcTestResult fromIvan = get(ivan, "/api/players/" + mariaId);
    MvcTestResult fromMaria = get(maria, "/api/players/" + ivanId);

    assertRecord(fromIvan, 2, 1);
    assertRecord(fromMaria, 1, 2);
  }

  @Test
  void headToHead_matchesThatDoNotCount_areLeftOut() {
    seed.singles(played("CONFIRMED", 1, 1), ivanId, mariaId);
    seed.singles(played("AWAITING_CONFIRMATION", 1, 2), ivanId, mariaId);
    seed.singles(played("DISPUTED", 2, 3), ivanId, mariaId);
    seed.singles(played("VOIDED", 1, 4), ivanId, mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertRecord(response, 1, 0);
    assertThat(response).bodyJson().extractingPath("$.headToHead.matches").asArray().hasSize(1);
  }

  @Test
  void headToHead_aResolvedDispute_counts() {
    seed.singles(played("RESOLVED", 2, 1), ivanId, mariaId);

    assertRecord(get(ivan, "/api/players/" + mariaId), 0, 1);
  }

  @Test
  void headToHead_doublesOnOppositeSides_isNotCounted() {
    seed.doubles(played("CONFIRMED", 1, 1), List.of(ivanId, petarId), List.of(mariaId, danaId));

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertRecord(response, 0, 0);
    assertThat(response).bodyJson().extractingPath("$.headToHead.matches").asArray().isEmpty();
  }

  @Test
  void headToHead_aMatchAgainstSomeoneElse_isNotCounted() {
    seed.singles(played("CONFIRMED", 1, 1), ivanId, petarId);
    seed.singles(played("CONFIRMED", 1, 2), mariaId, petarId);

    assertRecord(get(ivan, "/api/players/" + mariaId), 0, 0);
  }

  @Test
  void headToHead_moreMatchesThanShown_stillCountsAllOfThem() {
    for (int day = 1; day <= MATCHES_SHOWN + 2; day++) {
      seed.singles(played("CONFIRMED", 1, day), ivanId, mariaId);
    }

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertRecord(response, MATCHES_SHOWN + 2, 0);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.headToHead.matches")
        .asArray()
        .hasSize(MATCHES_SHOWN);
  }

  @Test
  void headToHead_matches_comeNewestFirst() {
    long oldest = seed.singles(played("CONFIRMED", 1, 1), ivanId, mariaId);
    long newest = seed.singles(played("CONFIRMED", 1, 3), ivanId, mariaId);
    long middle = seed.singles(played("CONFIRMED", 1, 2), ivanId, mariaId);

    MvcTestResult response = get(ivan, "/api/players/" + mariaId);

    assertThat(response)
        .bodyJson()
        .extractingPath("$.headToHead.matches[*].matchId")
        .asArray()
        .containsExactly((int) newest, (int) middle, (int) oldest);
  }

  @Test
  void headToHead_setsAreTurnedRoundWhenTheCallerWasSideTwo() {
    seed.singles(
        new Played("CONFIRMED", START, 2, List.of("6-7/5-7", "6-4", "tb:8-10")), mariaId, ivanId);

    MvcTestResult fromIvan = get(ivan, "/api/players/" + mariaId);
    MvcTestResult fromMaria = get(maria, "/api/players/" + ivanId);

    assertThat(setsOf(fromIvan)).containsExactly("7-6/7-5", "4-6", "tb:10-8");
    assertThat(setsOf(fromMaria)).containsExactly("6-7/5-7", "6-4", "tb:8-10");
    assertThat(fromIvan).bodyJson().extractingPath("$.headToHead.matches[0].won").isEqualTo(true);
    assertThat(fromMaria).bodyJson().extractingPath("$.headToHead.matches[0].won").isEqualTo(false);
  }

  @Test
  void headToHead_setsOfSideOne_stayAsEntered() {
    seed.singles(played("CONFIRMED", 1, 1), ivanId, mariaId);

    assertThat(setsOf(get(ivan, "/api/players/" + mariaId))).containsExactly("6-4", "6-3");
  }

  private Played played(String status, int winnerSide, int day) {
    return new Played(status, START.plusSeconds(day * 86_400L), winnerSide, STRAIGHT);
  }

  private static void assertRecord(MvcTestResult response, int wins, int losses) {
    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.headToHead.wins").isEqualTo(wins);
    assertThat(response).bodyJson().extractingPath("$.headToHead.losses").isEqualTo(losses);
  }

  // The sets in the notation of MatchSeed, so a whole set is compared at once.
  private static List<String> setsOf(MvcTestResult response) {
    List<?> sets =
        (List<?>)
            assertThat(response).bodyJson().extractingPath("$.headToHead.matches[0].sets").actual();
    return sets.stream().map(set -> notation((Map<?, ?>) set)).toList();
  }

  private static String notation(Map<?, ?> set) {
    String points = set.get("tiebreak1") + "-" + set.get("tiebreak2");
    if (Boolean.TRUE.equals(set.get("matchTiebreak"))) {
      return "tb:" + points;
    }
    String games = set.get("games1") + "-" + set.get("games2");
    return set.get("tiebreak1") == null ? games : games + "/" + points;
  }
}
