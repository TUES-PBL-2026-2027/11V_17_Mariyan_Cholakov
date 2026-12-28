package bg.deuce.tournament.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A drawn match: who is to play it, when and where, the score entered for it and who went on. */
@Entity
@Table(name = "tournament_matches")
public class TournamentMatch extends BaseEntity {

  public static final int COURT_LABEL_MAX_LENGTH = 30;

  @Column(name = "tournament_id", nullable = false, updatable = false)
  private Long tournamentId;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(nullable = false, updatable = false)
  private int round;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(nullable = false, updatable = false)
  private int position;

  @Column(name = "player1_id")
  private Long player1Id;

  @Column(name = "player2_id")
  private Long player2Id;

  @Column(name = "court_label", nullable = false)
  private String courtLabel;

  @Column(name = "starts_at", nullable = false)
  private Instant startsAt;

  @Column(name = "ends_at", nullable = false)
  private Instant endsAt;

  @Column(name = "match_id")
  private Long matchId;

  @Column(name = "next_match_id", updatable = false)
  private Long nextMatchId;

  @Column(name = "winner_id")
  private Long winnerId;

  @Column(nullable = false)
  private boolean walkover;

  protected TournamentMatch() {
    // Required by JPA.
  }

  /** The next match, where the winner goes, must be saved already; null when there is none. */
  public static TournamentMatch drawn(Long tournamentId, Pairing pairing, Placement placement) {
    var match = new TournamentMatch();
    match.tournamentId = tournamentId;
    match.round = pairing.at().round();
    match.position = pairing.at().position();
    match.player1Id = pairing.player1Id();
    match.player2Id = pairing.player2Id();
    match.nextMatchId = placement.nextMatchId();
    match.moveTo(placement.slot());
    return match;
  }

  public void moveTo(Slot slot) {
    requireUndecided();
    courtLabel = slot.courtLabel();
    startsAt = slot.startsAt();
    endsAt = slot.endsAt();
  }

  public void enterScore(Long enteredMatchId) {
    requireNoScore();
    matchId = enteredMatchId;
  }

  /** The entered score never counted, so another one can be entered. */
  public void dropScore() {
    matchId = null;
  }

  /** The entered score counts. */
  public void decide(Long winner) {
    requireUndecided();
    requirePlayer(winner);
    winnerId = winner;
  }

  /** The match can't be played; the given player goes through without a score. */
  public void walkOver(Long winner) {
    requireNoScore();
    decide(winner);
    walkover = true;
  }

  /** The winner of a feeding match takes their place here. */
  public void receive(Long playerId, BracketPosition from) {
    if (from.feedsFirstPlayer()) {
      player1Id = playerId;
    } else {
      player2Id = playerId;
    }
  }

  public void requireBothPlayers() {
    if (!hasBothPlayers()) {
      throw new TournamentStateException("The players of this match are not known yet");
    }
  }

  public void requireNoScore() {
    requireUndecided();
    requireBothPlayers();
    if (matchId != null) {
      throw new TournamentStateException("A score has been entered for this match already");
    }
  }

  private void requireUndecided() {
    if (isDecided()) {
      throw new TournamentStateException("This match is decided already");
    }
  }

  private void requirePlayer(Long userId) {
    if (!isPlayer(userId)) {
      throw new InvalidTournamentException("The winner must be one of the match's players");
    }
  }

  public boolean isDecided() {
    return winnerId != null;
  }

  /** Whether something has happened to it: a score was entered or a player went through. */
  public boolean isPlayed() {
    return matchId != null || isDecided();
  }

  public boolean hasBothPlayers() {
    return player1Id != null && player2Id != null;
  }

  public boolean isPlayer(Long userId) {
    return Objects.equals(userId, player1Id) || Objects.equals(userId, player2Id);
  }

  /** The other player, for one of the two. */
  public Long opponentOf(Long userId) {
    return userId.equals(player1Id) ? player2Id : player1Id;
  }

  /** The players known so far. */
  public List<Long> playerIds() {
    return Stream.of(player1Id, player2Id).filter(Objects::nonNull).toList();
  }

  public BracketPosition at() {
    return new BracketPosition(round, position);
  }

  public Slot slot() {
    return new Slot(courtLabel, startsAt, endsAt);
  }

  public Long getTournamentId() {
    return tournamentId;
  }

  public Long getPlayer1Id() {
    return player1Id;
  }

  public Long getPlayer2Id() {
    return player2Id;
  }

  public Long getMatchId() {
    return matchId;
  }

  public Long getNextMatchId() {
    return nextMatchId;
  }

  public Long getWinnerId() {
    return winnerId;
  }

  public boolean isWalkover() {
    return walkover;
  }
}
