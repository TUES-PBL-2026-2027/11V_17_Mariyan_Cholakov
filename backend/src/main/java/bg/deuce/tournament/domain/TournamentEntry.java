package bg.deuce.tournament.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One player in one tournament; the seed is set when the draw is made. */
@Entity
@Table(name = "tournament_entries")
public class TournamentEntry extends BaseEntity {

  @Column(name = "tournament_id", nullable = false, updatable = false)
  private Long tournamentId;

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @JdbcTypeCode(SqlTypes.SMALLINT)
  private Integer seed;

  protected TournamentEntry() {
    // Required by JPA.
  }

  public static TournamentEntry of(Long tournamentId, Long userId) {
    var entry = new TournamentEntry();
    entry.tournamentId = tournamentId;
    entry.userId = userId;
    return entry;
  }

  public void seed(int number) {
    this.seed = number;
  }

  public Long getTournamentId() {
    return tournamentId;
  }

  public Long getUserId() {
    return userId;
  }

  public Integer getSeed() {
    return seed;
  }
}
