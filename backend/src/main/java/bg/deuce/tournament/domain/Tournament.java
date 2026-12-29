package bg.deuce.tournament.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.LocalDate;

/** A singles tournament of a group. */
@Entity
@Table(name = "tournaments")
public class Tournament extends BaseEntity {

  public static final int NAME_MAX_LENGTH = 80;

  @Column(name = "group_id", nullable = false, updatable = false)
  private Long groupId;

  @Column(nullable = false, updatable = false)
  private String name;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, updatable = false)
  private TournamentFormatType format;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private TournamentStatus status;

  @Column(name = "starts_on", nullable = false)
  private LocalDate startsOn;

  @Column(name = "created_by", nullable = false, updatable = false)
  private Long createdBy;

  @Column(name = "winner_id")
  private Long winnerId;

  protected Tournament() {
    // Required by JPA.
  }

  /** The day is checked against today in Sofia. */
  public static Tournament open(NewTournament details, LocalDate today) {
    if (details.startsOn().isBefore(today)) {
      throw new InvalidTournamentException("A tournament cannot start in the past");
    }
    TournamentDates.requireNotTooFarAhead(details.startsOn(), today);
    var tournament = new Tournament();
    tournament.groupId = details.groupId();
    tournament.name = details.name();
    tournament.format = details.format();
    tournament.status = TournamentStatus.OPEN;
    tournament.startsOn = details.startsOn();
    tournament.createdBy = details.createdBy();
    return tournament;
  }

  public void requireOpen() {
    if (status != TournamentStatus.OPEN) {
      throw new TournamentStateException("The draw has been made already");
    }
  }

  public void requireRunning() {
    if (status != TournamentStatus.RUNNING) {
      throw new TournamentStateException("The tournament is not running");
    }
  }

  /**
   * The draw is made and play starts on the given day. A day that has passed is not refused here:
   * the draw refuses it by the time of its first match.
   */
  public void start(LocalDate day, LocalDate today) {
    requireOpen();
    TournamentDates.requireNotTooFarAhead(day, today);
    startsOn = day;
    status = TournamentStatus.RUNNING;
  }

  public void finish(Long championId) {
    requireRunning();
    status = TournamentStatus.FINISHED;
    winnerId = championId;
  }

  public boolean isOpen() {
    return status == TournamentStatus.OPEN;
  }

  public boolean isRunning() {
    return status == TournamentStatus.RUNNING;
  }

  public Long getGroupId() {
    return groupId;
  }

  public String getName() {
    return name;
  }

  public TournamentFormatType getFormat() {
    return format;
  }

  public TournamentStatus getStatus() {
    return status;
  }

  public LocalDate getStartsOn() {
    return startsOn;
  }

  public Long getWinnerId() {
    return winnerId;
  }
}
