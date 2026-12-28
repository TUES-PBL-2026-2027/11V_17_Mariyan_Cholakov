package bg.deuce.match.repository;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeReason;
import bg.deuce.match.domain.DisputeReport;
import bg.deuce.match.domain.DisputeResolution;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchFormat;
import bg.deuce.match.domain.MatchSet;
import bg.deuce.match.domain.MatchSource;
import bg.deuce.match.domain.NewMatch;
import bg.deuce.match.domain.Score;
import bg.deuce.match.domain.SetScore;
import bg.deuce.match.domain.Tiebreak;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class DisputeRepositoryTest {

  private static final Instant NOW = Instant.now().truncatedTo(ChronoUnit.MICROS);

  @Autowired private DisputeRepository disputes;
  @Autowired private MatchRepository matches;
  @Autowired private UserRepository users;
  @Autowired private JdbcTemplate jdbc;

  private Long first;
  private Long second;
  private Long matchId;

  @BeforeEach
  void setUp() {
    new DatabaseCleanup(jdbc).clean();
    first = users.save(User.withPassword("first@example.com", "hash", "First")).getId();
    second = users.save(User.withPassword("second@example.com", "hash", "Second")).getId();
    var score = Score.of(List.of(MatchSet.of(6, 3), MatchSet.of(6, 4)));
    matchId =
        matches
            .save(
                Match.record(
                    new NewMatch(
                        MatchSource.PAST_RESULT,
                        null,
                        null,
                        MatchFormat.SINGLES,
                        NOW.minus(Duration.ofDays(3)),
                        first,
                        List.of(first),
                        List.of(second),
                        score),
                    NOW))
            .getId();
  }

  @AfterEach
  void tearDown() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void save_proposedSets_roundTripThroughJsonbWithEveryKindOfSet() {
    Score proposal =
        Score.of(
            List.of(
                MatchSet.withTiebreak(6, 7, new Tiebreak(5, 7)),
                MatchSet.of(6, 4),
                MatchSet.matchTiebreak(8, 10)));
    Dispute saved =
        disputes.saveAndFlush(
            Dispute.raise(
                matchId,
                second,
                new DisputeReport(DisputeReason.WRONG_SCORE, "see you", proposal)));

    Dispute reloaded = disputes.findByMatchId(matchId).orElseThrow();

    assertThat(reloaded.getId()).isEqualTo(saved.getId());
    assertThat(reloaded.getProposedSets())
        .containsExactly(
            new SetScore(6, 7, 5, 7, false),
            new SetScore(6, 4, null, null, false),
            new SetScore(null, null, 8, 10, true));
    assertThat(reloaded.proposal()).contains(proposal);
    assertThat(reloaded.getReason()).isEqualTo(DisputeReason.WRONG_SCORE);
    assertThat(reloaded.getComment()).isEqualTo("see you");
    assertThat(reloaded.getCreatedAt()).isNotNull();
    assertThat(
            jdbc.queryForObject(
                "SELECT jsonb_typeof(proposed_sets) FROM disputes WHERE match_id = ?",
                String.class,
                matchId))
        .isEqualTo("array");
  }

  @Test
  void save_withoutProposal_storesNullAndResolutionRoundTrips() {
    Dispute dispute =
        Dispute.raise(matchId, second, new DisputeReport(DisputeReason.DIDNT_PLAY, null, null));
    dispute.resolve(DisputeResolution.VOIDED, null, NOW);
    disputes.saveAndFlush(dispute);

    Dispute reloaded = disputes.findByMatchId(matchId).orElseThrow();

    assertThat(reloaded.getProposedSets()).isNull();
    assertThat(reloaded.proposal()).isEmpty();
    assertThat(reloaded.getResolution()).isEqualTo(DisputeResolution.VOIDED);
    assertThat(reloaded.getResolvedBy()).isNull();
    assertThat(reloaded.getResolvedAt()).isEqualTo(NOW);
    // The migration tells the two kinds of dispute apart by SQL NULL, which a JSON null is not.
    assertThat(
            jdbc.queryForObject(
                "SELECT proposed_sets IS NULL FROM disputes WHERE match_id = ?",
                Boolean.class,
                matchId))
        .isTrue();
  }

  @Test
  void findByMatchIdIn_returnsTheDisputesOfThoseMatchesOnly() {
    disputes.saveAndFlush(
        Dispute.raise(matchId, second, new DisputeReport(DisputeReason.DIDNT_PLAY, null, null)));

    assertThat(disputes.findByMatchIdIn(List.of(matchId, matchId + 1000))).hasSize(1);
    assertThat(disputes.findByMatchIdIn(List.of(matchId + 1000))).isEmpty();
  }

  @Test
  void findByMatchId_aDisputeAnAdminSettled_isStillRead() {
    jdbc.update(
        "INSERT INTO disputes (match_id, raised_by, reason, resolution, resolved_at)"
            + " VALUES (?, ?, 'OTHER', 'KEPT_SCORE', now())",
        matchId,
        second);

    Dispute reloaded = disputes.findByMatchId(matchId).orElseThrow();

    assertThat(reloaded.getReason()).isEqualTo(DisputeReason.OTHER);
    assertThat(reloaded.getResolution()).isEqualTo(DisputeResolution.KEPT_SCORE);
  }
}
