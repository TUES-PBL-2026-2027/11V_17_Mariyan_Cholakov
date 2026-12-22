package bg.deuce.flow;

import static bg.deuce.flow.FlowResponses.numbers;
import static bg.deuce.flow.FlowResponses.value;
import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.rating.domain.Rating;
import java.time.Duration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** What players do from sign-up to the leaderboard, every step through the HTTP API. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class PlayerFlowTest {

  private static final Duration BETWEEN_PAST_GAMES = Duration.ofHours(2);
  private static final int FIRST_PLACE = 1;
  private static final int SECOND_PLACE = 2;
  private static final String AUTHOR = "Ivan";
  private static final String OPPONENT = "Maria";
  private static final String RANKED_IDS = "$.entries[*].userId";

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private FlowApi api;
  private GameTimeShortcut time;
  private Venue venue;
  private int gamesPlayed;

  @BeforeEach
  void setUp() {
    cleanUp();
    api = new FlowApi(mvc);
    time = new GameTimeShortcut(jdbc);
    venue = api.anyVenue();
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void confirmedMatch_movesBothRatings() {
    FlowPlayer ivan = api.signUp(AUTHOR, venue);
    FlowPlayer maria = api.signUp(OPPONENT, venue);
    double ivanBefore = ivan.rating();
    double mariaBefore = maria.rating();

    long match = playAndEnterWin(ivan, maria);
    maria.confirm(match);

    assertThat(ivan.statusOfMatch(match)).isEqualTo("CONFIRMED");
    assertWon(ivan, ivanBefore, match);
    assertLost(maria, mariaBefore, match);
    assertThat(ivan.notificationKinds()).containsExactly("PLAYER_JOINED");
    assertThat(maria.notificationKinds()).containsExactly("SCORE_TO_CONFIRM");
  }

  @Test
  void enoughConfirmedMatches_putBothPlayersInTheCityRanking() {
    FlowPlayer ivan = api.signUp(AUTHOR, venue);
    FlowPlayer maria = api.signUp(OPPONENT, venue);
    for (int game = 1; game < Rating.PROVISIONAL_MATCHES; game++) {
      maria.confirm(playAndEnterWin(ivan, maria));
    }
    long last = playAndEnterWin(ivan, maria);
    assertNotRanked(ivan);
    assertNotRanked(maria);

    maria.confirm(last);

    assertRanking(ivan, maria);
    assertOwnPosition(ivan, FIRST_PLACE);
    assertOwnPosition(maria, SECOND_PLACE);
  }

  @Test
  void disputedGroupMatch_ratesTheScoreTheOwnerResolvesItWith() {
    FlowPlayer owner = api.signUp("Admin", venue);
    FlowPlayer ivan = api.signUp(AUTHOR, venue);
    FlowPlayer maria = api.signUp(OPPONENT, venue);
    FlowGroup group = createGroupWith(owner, ivan, maria);
    double ivanBefore = ivan.rating();
    double mariaBefore = maria.rating();
    long match = playAndEnterWin(ivan, maria, group.id());

    maria.disputeAsActualWinner(match);
    assertThat(maria.statusOfMatch(match)).isEqualTo("DISPUTED");
    assertUnrated(ivan, ivanBefore);
    assertUnrated(maria, mariaBefore);

    owner.resolveWithProposal(match);
    assertThat(maria.statusOfMatch(match)).isEqualTo("RESOLVED");
    assertWon(maria, mariaBefore, match);
    assertLost(ivan, ivanBefore, match);
  }

  private FlowGroup createGroupWith(FlowPlayer owner, FlowPlayer first, FlowPlayer second) {
    FlowGroup group = owner.createGroup("Club");
    first.joinGroup(group);
    second.joinGroup(group);
    return group;
  }

  private long playAndEnterWin(FlowPlayer author, FlowPlayer opponent) {
    return playAndEnterWin(author, opponent, null);
  }

  /** Posts, finds in the feed, joins, plays and enters the author's win; returns the match. */
  private long playAndEnterWin(FlowPlayer author, FlowPlayer opponent, Long groupId) {
    long posted = author.postSinglesGame(venue, groupId);
    long found = opponent.onlyGameInFeed();
    assertThat(found).isEqualTo(posted);
    opponent.join(found);
    // Each game starts at its own time, as two games of the same players would in real life.
    time.moveStartIntoThePast(found, BETWEEN_PAST_GAMES.multipliedBy(++gamesPlayed));
    return author.enterWin(found);
  }

  private void assertWon(FlowPlayer winner, double ratingBefore, long match) {
    assertThat(winner.rating()).isGreaterThan(ratingBefore);
    assertThat(winner.ratedMatchIds()).containsExactly(match);
  }

  private void assertLost(FlowPlayer loser, double ratingBefore, long match) {
    assertThat(loser.rating()).isLessThan(ratingBefore);
    assertThat(loser.ratedMatchIds()).containsExactly(match);
  }

  private void assertUnrated(FlowPlayer player, double ratingBefore) {
    assertThat(player.rating()).isEqualTo(ratingBefore);
    assertThat(player.ratedMatchIds()).isEmpty();
  }

  private void assertNotRanked(FlowPlayer player) {
    MvcTestResult ranking = player.cityRanking();
    assertThat(numbers(ranking, RANKED_IDS)).isEmpty();
    assertThat(value(ranking, "$.me")).isNull();
  }

  private void assertRanking(FlowPlayer first, FlowPlayer second) {
    assertThat(numbers(first.cityRanking(), RANKED_IDS)).containsExactly(first.id(), second.id());
  }

  private void assertOwnPosition(FlowPlayer player, int position) {
    MvcTestResult ranking = player.cityRanking();
    assertThat(value(ranking, "$.me.userId")).isEqualTo((int) player.id());
    assertThat(value(ranking, "$.me.position")).isEqualTo(position);
  }
}
