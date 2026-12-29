package bg.deuce.match.repository;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GamePost;
import bg.deuce.game.domain.NewGame;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReason;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.DueMatch;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchFormat;
import bg.deuce.match.domain.MatchPlayer;
import bg.deuce.match.domain.MatchSet;
import bg.deuce.match.domain.MatchSource;
import bg.deuce.match.domain.MatchStatus;
import bg.deuce.match.domain.NewMatch;
import bg.deuce.match.domain.Score;
import bg.deuce.match.domain.Tiebreak;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class MatchRepositoryTest {

  private static final Instant NOW = Instant.now().truncatedTo(ChronoUnit.MICROS);

  @Autowired private MatchRepository matches;
  @Autowired private UserRepository users;
  @Autowired private GamePostRepository games;
  @Autowired private JdbcTemplate jdbc;
  @Autowired private TransactionTemplate transaction;

  private Long first;
  private Long second;

  @BeforeEach
  void setUp() {
    new DatabaseCleanup(jdbc).clean();
    first = users.save(User.withPassword("first@example.com", "hash", "First")).getId();
    second = users.save(User.withPassword("second@example.com", "hash", "Second")).getId();
  }

  @AfterEach
  void tearDown() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void save_pastResult_keepsSetsInOrderPlayersAndWinner() {
    Score score =
        Score.of(
            List.of(
                MatchSet.withTiebreak(6, 7, new Tiebreak(5, 7)),
                MatchSet.of(6, 4),
                MatchSet.matchTiebreak(10, 8)));
    Match saved = matches.saveAndFlush(Match.record(pastResult(score), NOW));

    Match reloaded = matches.findById(saved.getId()).orElseThrow();

    assertThat(reloaded.score()).isEqualTo(score);
    assertThat(reloaded.getWinnerSide()).isEqualTo(1);
    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.AWAITING_CONFIRMATION);
    assertThat(reloaded.getPlayers())
        .containsExactlyInAnyOrder(new MatchPlayer(first, 1), new MatchPlayer(second, 2));
    assertThat(reloaded.getConfirmDeadline()).isEqualTo(NOW.plus(Duration.ofHours(48)));
    assertThat(reloaded.getCreatedAt()).isNotNull();
    assertThat(
            jdbc.queryForList(
                "SELECT set_no FROM match_sets WHERE match_id = ? ORDER BY set_no",
                Integer.class,
                saved.getId()))
        .containsExactly(1, 2, 3);
  }

  @Test
  void save_matchTiebreak_storesNoGames() {
    Score score =
        Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(3, 6), MatchSet.matchTiebreak(10, 8)));
    Match saved = matches.saveAndFlush(Match.record(pastResult(score), NOW));

    Map<String, Object> row =
        jdbc.queryForMap(
            "SELECT games_side1, tiebreak_side1, is_match_tiebreak FROM match_sets"
                + " WHERE match_id = ? AND set_no = 3",
            saved.getId());

    assertThat(row.get("games_side1")).isNull();
    assertThat(row.get("tiebreak_side1")).isEqualTo(10);
    assertThat(row.get("is_match_tiebreak")).isEqualTo(true);
  }

  @Test
  void save_gameMatch_isTiedToTheGamePost() {
    Long clubId = jdbc.queryForObject("SELECT id FROM clubs LIMIT 1", Long.class);
    Instant start = NOW.plus(Duration.ofDays(1));
    NewGame terms =
        new NewGame(
            clubId,
            null,
            GameFormat.SINGLES,
            start,
            start.plus(Duration.ofHours(1)),
            new BigDecimal("3.0"),
            new BigDecimal("4.0"),
            false,
            null);
    GamePost post = games.saveAndFlush(GamePost.open(first, "ABCDEFGHJK", terms));
    var score = Score.of(List.of(MatchSet.of(6, 3), MatchSet.of(6, 4)));
    NewMatch game =
        new NewMatch(
            MatchSource.GAME,
            post.getId(),
            null,
            MatchFormat.SINGLES,
            NOW.minus(Duration.ofHours(1)),
            first,
            List.of(first),
            List.of(second),
            score);

    Match saved = matches.saveAndFlush(Match.record(game, NOW));

    Match reloaded = matches.findById(saved.getId()).orElseThrow();
    assertThat(reloaded.getSource()).isEqualTo(MatchSource.GAME);
    assertThat(reloaded.getGamePostId()).isEqualTo(post.getId());
    assertThat(reloaded.canAnswer(second)).isTrue();
  }

  @Test
  void save_confirmedMatch_keepsConfirmer() {
    var match = Match.record(pastResult(simpleScore()), NOW);
    match.confirm(second, NOW.plusSeconds(60));

    Match reloaded = matches.findById(matches.saveAndFlush(match).getId()).orElseThrow();

    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(reloaded.getConfirmedBy()).isEqualTo(second);
    assertThat(reloaded.getConfirmedAt()).isEqualTo(NOW.plusSeconds(60));
  }

  @Test
  void save_autoConfirmedMatch_hasNoConfirmer() {
    var match = Match.record(pastResult(simpleScore()), NOW);
    match.autoConfirm(null, NOW.plus(Duration.ofHours(48)));

    Match reloaded = matches.findById(matches.saveAndFlush(match).getId()).orElseThrow();

    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.CONFIRMED);
    assertThat(reloaded.getConfirmedBy()).isNull();
    assertThat(reloaded.getConfirmedAt()).isNotNull();
  }

  @Test
  void save_disputedMatch_keepsTheNewDeadlineAndNoConfirmedAt() {
    var match = Match.record(pastResult(simpleScore()), NOW);
    match.dispute(second, wrongScore(), NOW.plusSeconds(60));

    Match reloaded = matches.findById(matches.saveAndFlush(match).getId()).orElseThrow();

    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.DISPUTED);
    assertThat(reloaded.getConfirmDeadline())
        .isEqualTo(NOW.plusSeconds(60).plus(Duration.ofHours(48)));
    assertThat(reloaded.getConfirmedAt()).isNull();
  }

  @Test
  void save_acceptedProposal_replacesTheSets() {
    var match = Match.record(pastResult(simpleScore()), NOW);
    Dispute dispute = match.dispute(second, wrongScore(), NOW);
    match.acceptDispute(dispute, first, NOW.plusSeconds(5));

    Match saved = matches.saveAndFlush(match);
    Match reloaded = matches.findById(saved.getId()).orElseThrow();

    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.RESOLVED);
    assertThat(reloaded.score()).isEqualTo(wrongScore().proposal());
    assertThat(reloaded.getWinnerSide()).isEqualTo(2);
    assertThat(reloaded.getConfirmedAt()).isEqualTo(NOW.plusSeconds(5));
    assertThat(
            jdbc.queryForObject(
                "SELECT count(*) FROM match_sets WHERE match_id = ?", Integer.class, saved.getId()))
        .isEqualTo(3);
  }

  @Test
  void save_voidedMatch_hasNoConfirmedAt() {
    var match = Match.record(pastResult(simpleScore()), NOW);
    Dispute dispute = match.dispute(second, wrongScore(), NOW);
    match.rejectDispute(dispute, first, NOW);

    Match reloaded = matches.findById(matches.saveAndFlush(match).getId()).orElseThrow();

    assertThat(reloaded.getStatus()).isEqualTo(MatchStatus.VOIDED);
    assertThat(reloaded.getConfirmedAt()).isNull();
  }

  @Test
  void findDue_takesBothKindsOfWaitOncePastTheirDeadline() {
    var waiting = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));
    var disputed = Match.record(pastResult(simpleScore()), NOW);
    disputed.dispute(second, wrongScore(), NOW.plusSeconds(60));
    matches.saveAndFlush(disputed);
    var confirmed = Match.record(pastResult(simpleScore()), NOW);
    confirmed.confirm(second, NOW);
    matches.saveAndFlush(confirmed);

    Instant firstDue = NOW.plus(Duration.ofHours(48));

    assertThat(matches.findDue(firstDue, DueMatch.BEFORE_ALL, Pageable.ofSize(10)))
        .extracting(DueMatch::id)
        .containsExactly(waiting.getId());
    assertThat(matches.findDue(firstDue.plusSeconds(60), DueMatch.BEFORE_ALL, Pageable.ofSize(10)))
        .extracting(DueMatch::id)
        .containsExactly(waiting.getId(), disputed.getId());
  }

  @Test
  void findDue_readsOnAfterTheGivenMatch_alsoWhenDeadlinesAreEqual() {
    var first = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));
    var sameDeadline = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));
    var later = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW.plusSeconds(1)));
    Instant now = NOW.plus(Duration.ofHours(49));

    DueMatch head = matches.findDue(now, DueMatch.BEFORE_ALL, Pageable.ofSize(1)).getFirst();
    assertThat(head.id()).isEqualTo(first.getId());
    assertThat(matches.findDue(now, head, Pageable.ofSize(10)))
        .extracting(DueMatch::id)
        .containsExactly(sameDeadline.getId(), later.getId());
  }

  @Test
  void countVoidedOfPlayer_countsVoidedMatchesOnEitherSide() {
    var voided = Match.record(pastResult(simpleScore()), NOW);
    voided.dispute(second, new DisputeReport(DisputeReason.DIDNT_PLAY, null, null), NOW);
    matches.saveAndFlush(voided);
    matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));

    assertThat(matches.countVoidedOfPlayer(first)).isEqualTo(1);
    assertThat(matches.countVoidedOfPlayer(second)).isEqualTo(1);
    assertThat(matches.countVoidedOfPlayer(-1L)).isZero();
  }

  @Test
  void findByIdForUpdate_returnsTheMatchWithItsSetsAndPlayers() {
    Match saved = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));

    Integer locked =
        transaction.execute(status -> {
          Match match = matches.findByIdForUpdate(saved.getId()).orElseThrow();
          return match.score().sets().size() + match.getPlayers().size();
        });

    assertThat(locked).isEqualTo(4);
  }

  @Test
  void findByIdForUpdate_unknownMatch_isEmpty() {
    Optional<Match> found = transaction.execute(status -> matches.findByIdForUpdate(-1L));

    assertThat(found).isEmpty();
  }

  @Test
  void existsByGamePostId_onlyForAMatchTiedToThatGame() {
    Match saved = matches.saveAndFlush(Match.record(pastResult(simpleScore()), NOW));

    assertThat(saved.getGamePostId()).isNull();
    assertThat(matches.existsByGamePostId(-1L)).isFalse();
  }

  private static DisputeReport wrongScore() {
    Score proposal =
        Score.of(List.of(MatchSet.of(4, 6), MatchSet.of(6, 3), MatchSet.matchTiebreak(8, 10)));
    return new DisputeReport(DisputeReason.WRONG_SCORE, null, proposal);
  }

  private static Score simpleScore() {
    return Score.of(List.of(MatchSet.of(6, 3), MatchSet.of(6, 4)));
  }

  private NewMatch pastResult(Score score) {
    return new NewMatch(
        MatchSource.PAST_RESULT,
        null,
        null,
        MatchFormat.SINGLES,
        NOW.minus(Duration.ofDays(3)),
        first,
        List.of(first),
        List.of(second),
        score);
  }
}
