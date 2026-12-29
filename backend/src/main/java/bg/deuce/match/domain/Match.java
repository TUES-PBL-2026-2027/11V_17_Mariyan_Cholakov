package bg.deuce.match.domain;

import static bg.deuce.match.domain.MatchRules.FIRST_SIDE;
import static bg.deuce.match.domain.MatchRules.SECOND_SIDE;

import bg.deuce.common.BaseEntity;
import bg.deuce.common.Paging;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.OptionalInt;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.ListIndexBase;
import org.hibernate.annotations.ListIndexJdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A played match: who played, the score they entered, and whether the other side accepts it. */
@Entity
@Table(name = "matches")
public class Match extends BaseEntity {

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private MatchSource source;

  // Only for a match played from a game post.
  @Column(name = "game_post_id", updatable = false)
  private Long gamePostId;

  // The group whose members may read it; null when the match belongs to no group.
  @Column(name = "group_id")
  private Long groupId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private MatchFormat format;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private MatchStatus status;

  @Column(name = "played_at", nullable = false, updatable = false)
  private Instant playedAt;

  @Column(name = "entered_by", nullable = false, updatable = false)
  private Long enteredBy;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "winner_side")
  private Integer winnerSide;

  @Column(name = "confirm_deadline", nullable = false)
  private Instant confirmDeadline;

  // Null when nobody confirmed it, which is also the case after an automatic confirmation.
  @Column(name = "confirmed_by")
  private Long confirmedBy;

  @Column(name = "confirmed_at")
  private Instant confirmedAt;

  // The batch size lets a page of matches load its sets and players in one query each.
  @BatchSize(size = Paging.MAX_SIZE)
  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "match_sets", joinColumns = @JoinColumn(name = "match_id"))
  @OrderColumn(name = "set_no")
  @ListIndexBase(1)
  @ListIndexJdbcTypeCode(SqlTypes.SMALLINT)
  private List<MatchSet> sets = new ArrayList<>();

  @BatchSize(size = Paging.MAX_SIZE)
  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "match_players", joinColumns = @JoinColumn(name = "match_id"))
  private List<MatchPlayer> players = new ArrayList<>();

  protected Match() {
    // Required by JPA.
  }

  /** Checks the match and returns it waiting for the other side to confirm the score. */
  public static Match record(NewMatch match, Instant now) {
    Instant playedAt = microseconds(match.playedAt());
    Instant recordedAt = microseconds(now);
    requireValidSource(match);
    requireValidPlayers(match);
    requirePlayedBy(playedAt, recordedAt);
    var recorded = new Match();
    recorded.source = match.source();
    recorded.gamePostId = match.gamePostId();
    recorded.groupId = match.groupId();
    recorded.format = match.format();
    recorded.status = MatchStatus.AWAITING_CONFIRMATION;
    recorded.playedAt = playedAt;
    recorded.enteredBy = match.enteredBy();
    recorded.winnerSide = match.score().winnerSide();
    recorded.confirmDeadline = recordedAt.plus(MatchRules.AUTO_CONFIRM_AFTER);
    recorded.sets.addAll(match.score().sets());
    addPlayers(recorded.players, match.side1(), FIRST_SIDE);
    addPlayers(recorded.players, match.side2(), SECOND_SIDE);
    return recorded;
  }

  public void confirm(Long userId, Instant now) {
    status.state().confirm(this, userId, microseconds(now));
  }

  /** Only for a tournament match; whether the user organises it is for the caller to check. */
  public void confirmByOrganiser(Long userId, Instant now) {
    if (source != MatchSource.TOURNAMENT) {
      throw new IllegalMatchTransitionException("Only a tournament score has an organiser");
    }
    status.state().confirmByOrganiser(this, userId, microseconds(now));
  }

  /**
   * Raises the caller's objection to the score and returns it, to be saved. With a proposed score
   * the other side has as long to answer it as they had for the score; without one the match is
   * voided at once.
   */
  public Dispute dispute(Long userId, DisputeReport report, Instant now) {
    var dispute = Dispute.raise(getId(), userId, report);
    status.state().dispute(this, dispute, microseconds(now));
    return dispute;
  }

  /** The proposed score becomes the match's. */
  public void acceptDispute(Dispute dispute, Long userId, Instant now) {
    var answer = new PlayerAnswer(userId, microseconds(now));
    status.state().acceptDispute(this, dispute, answer);
  }

  /** The two sides do not agree, so the match is voided. */
  public void rejectDispute(Dispute dispute, Long userId, Instant now) {
    var answer = new PlayerAnswer(userId, microseconds(now));
    status.state().rejectDispute(this, dispute, answer);
  }

  /**
   * Ends a wait nobody answered once its deadline has passed: the score is confirmed, or the
   * proposal against it is accepted. The dispute is null for a match that has none.
   */
  public void autoConfirm(Dispute dispute, Instant now) {
    status.state().autoConfirm(this, dispute, microseconds(now));
  }

  void markConfirmed(Long confirmedBy, Instant confirmedAt) {
    this.status = MatchStatus.CONFIRMED;
    this.confirmedBy = confirmedBy;
    this.confirmedAt = confirmedAt;
  }

  void markDisputed(Instant answerDeadline) {
    this.status = MatchStatus.DISPUTED;
    this.confirmDeadline = answerDeadline;
  }

  void markResolved(Score agreedScore, Instant resolvedAt) {
    sets.clear();
    sets.addAll(agreedScore.sets());
    winnerSide = agreedScore.winnerSide();
    this.status = MatchStatus.RESOLVED;
    this.confirmedAt = resolvedAt;
  }

  void markVoided() {
    this.status = MatchStatus.VOIDED;
  }

  void requireDue(Instant now) {
    if (now.isBefore(confirmDeadline)) {
      throw new IllegalMatchTransitionException(
          "Cannot auto-confirm a match that is not past its confirmation deadline yet");
    }
  }

  private static Instant microseconds(Instant time) {
    return time.truncatedTo(ChronoUnit.MICROS);
  }

  public Score score() {
    return Score.of(sets);
  }

  public boolean isPlayer(Long userId) {
    return sideOf(userId).isPresent();
  }

  public OptionalInt sideOf(Long userId) {
    return players.stream()
        .filter(player -> player.userId().equals(userId))
        .mapToInt(MatchPlayer::side)
        .findFirst();
  }

  /** The user ids of side 1, in id order. */
  public List<Long> side1() {
    return userIdsOn(FIRST_SIDE);
  }

  /** The user ids of side 2, in id order. */
  public List<Long> side2() {
    return userIdsOn(SECOND_SIDE);
  }

  /** The user ids of every player, in id order. */
  public List<Long> playerIds() {
    return players.stream().map(MatchPlayer::userId).sorted().toList();
  }

  /**
   * The players who may confirm or dispute the score, in id order: those not on the side of whoever
   * entered it, or the losing side when the enterer did not play.
   */
  public List<Long> answeringPlayerIds() {
    return playerIds().stream().filter(this::isOnAnsweringSide).toList();
  }

  /**
   * Whether the user may confirm or dispute the score right now. Only a waiting match allows it.
   */
  public boolean canAnswer(Long userId) {
    return status.state().awaitsAnswer() && isOnAnsweringSide(userId);
  }

  /**
   * Whether the user may accept or reject the proposed score right now. The dispute is null when
   * the match has none.
   */
  public boolean canAnswerDispute(Long userId, Dispute dispute) {
    return dispute != null
        && status.state().awaitsDisputeAnswer()
        && areOpponents(userId, dispute.getRaisedBy());
  }

  /** Whether both played, on different sides. */
  boolean areOpponents(Long userId, Long otherId) {
    OptionalInt side = sideOf(userId);
    OptionalInt otherSide = sideOf(otherId);
    return side.isPresent() && otherSide.isPresent() && side.getAsInt() != otherSide.getAsInt();
  }

  /** The players on the side across from the given player, in id order. */
  public List<Long> opponentIds(Long userId) {
    return playerIds().stream().filter(other -> areOpponents(userId, other)).toList();
  }

  /**
   * A player who is not on the side of whoever entered the score. When the enterer is not a player
   * (a group admin adding an old result), a player of the losing side: the winners' word alone must
   * not make count a score that may be the wrong way round.
   */
  boolean isOnAnsweringSide(Long userId) {
    OptionalInt side = sideOf(userId);
    if (side.isEmpty()) {
      return false;
    }
    OptionalInt entererSide = sideOf(enteredBy);
    return side.getAsInt() != entererSide.orElse(winnerSide);
  }

  private List<Long> userIdsOn(int side) {
    return players.stream()
        .filter(player -> player.side() == side)
        .map(MatchPlayer::userId)
        .sorted()
        .toList();
  }

  private static void requirePlayedBy(Instant playedAt, Instant now) {
    if (playedAt.isAfter(now)) {
      throw new InvalidMatchException("A match cannot be played in the future");
    }
  }

  private static void requireValidSource(NewMatch match) {
    boolean fromGame = match.source() == MatchSource.GAME;
    if (fromGame != (match.gamePostId() != null)) {
      throw new InvalidMatchException("A game post belongs to a match from a game, and only to it");
    }
  }

  private static void requireValidPlayers(NewMatch match) {
    int perSide = match.format().playersPerSide();
    if (match.side1().size() != perSide || match.side2().size() != perSide) {
      throw new InvalidMatchException(
          "A %s match has %d player(s) on each side".formatted(match.format(), perSide));
    }
    var everyone = new HashSet<Long>(match.side1());
    everyone.addAll(match.side2());
    if (everyone.size() != perSide * 2) {
      throw new InvalidMatchException("A player cannot be in a match twice");
    }
  }

  private static void addPlayers(List<MatchPlayer> players, List<Long> userIds, int side) {
    userIds.forEach(userId -> players.add(new MatchPlayer(userId, side)));
  }

  public MatchSource getSource() {
    return source;
  }

  public Long getGamePostId() {
    return gamePostId;
  }

  public Long getGroupId() {
    return groupId;
  }

  public MatchFormat getFormat() {
    return format;
  }

  public MatchStatus getStatus() {
    return status;
  }

  public Instant getPlayedAt() {
    return playedAt;
  }

  public Long getEnteredBy() {
    return enteredBy;
  }

  public Integer getWinnerSide() {
    return winnerSide;
  }

  public Instant getConfirmDeadline() {
    return confirmDeadline;
  }

  public Long getConfirmedBy() {
    return confirmedBy;
  }

  public Instant getConfirmedAt() {
    return confirmedAt;
  }

  public List<MatchPlayer> getPlayers() {
    return List.copyOf(players);
  }
}
