package bg.deuce.match.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A player's objection to a match's score, and how it ended. A match has at most one. */
@Entity
@Table(name = "disputes")
public class Dispute extends BaseEntity {

  // Same limit as the column size.
  public static final int COMMENT_MAX_LENGTH = 300;

  @Column(name = "match_id", nullable = false, updatable = false)
  private Long matchId;

  @Column(name = "raised_by", nullable = false, updatable = false)
  private Long raisedBy;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private DisputeReason reason;

  @Column(updatable = false)
  private String comment;

  // From the first side's point of view, like the match's own sets.
  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "proposed_sets", updatable = false)
  private List<SetScore> proposedSets;

  @Enumerated(EnumType.STRING)
  private DisputeResolution resolution;

  // Who accepted or rejected the proposal. Null while open and when nobody did: it lapsed, or
  // there was no proposal to answer.
  @Column(name = "resolved_by")
  private Long resolvedBy;

  @Column(name = "resolved_at")
  private Instant resolvedAt;

  protected Dispute() {
    // Required by JPA.
  }

  public static Dispute raise(Long matchId, Long raisedBy, DisputeReport report) {
    var dispute = new Dispute();
    dispute.matchId = matchId;
    dispute.raisedBy = raisedBy;
    dispute.reason = report.reason();
    dispute.comment = report.comment();
    if (report.proposal() != null) {
      dispute.proposedSets = report.proposal().sets().stream().map(SetScore::of).toList();
    }
    return dispute;
  }

  /** Ends the dispute. A null resolver means no player answered it. */
  public void resolve(DisputeResolution outcome, Long resolverId, Instant now) {
    if (isResolved()) {
      throw new IllegalMatchTransitionException("This dispute is already resolved");
    }
    this.resolution = outcome;
    this.resolvedBy = resolverId;
    this.resolvedAt = now.truncatedTo(ChronoUnit.MICROS);
  }

  public boolean isResolved() {
    return resolution != null;
  }

  /** The proposed score, which is about to replace the entered one. */
  public Score requireProposal() {
    return proposal()
        .orElseThrow(
            () -> new IllegalMatchTransitionException("This dispute has no proposed score to use"));
  }

  /** The score the disputing player proposed, if they did. */
  public Optional<Score> proposal() {
    return Optional.ofNullable(proposedSets).map(SetScore::toScore);
  }

  public Long getMatchId() {
    return matchId;
  }

  public Long getRaisedBy() {
    return raisedBy;
  }

  public DisputeReason getReason() {
    return reason;
  }

  public String getComment() {
    return comment;
  }

  public List<SetScore> getProposedSets() {
    return proposedSets;
  }

  public DisputeResolution getResolution() {
    return resolution;
  }

  public Long getResolvedBy() {
    return resolvedBy;
  }

  public Instant getResolvedAt() {
    return resolvedAt;
  }
}
