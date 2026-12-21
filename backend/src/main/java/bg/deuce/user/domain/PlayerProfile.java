package bg.deuce.user.domain;

import bg.deuce.club.domain.District;
import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** What a player tells about themselves: self-rated level, birth year and home district. */
// Only changed columns are written. Saving the profile form must not write back a reliability score
// read before a penalty landed in another transaction.
@Entity
@DynamicUpdate
@Table(name = "player_profiles")
public class PlayerProfile extends BaseEntity {

  // Same bounds as the CHECK constraint on player_profiles.birth_year.
  public static final int MIN_BIRTH_YEAR = 1930;
  public static final int MAX_BIRTH_YEAR = 2020;

  // Same bounds as the CHECK constraint on player_profiles.reliability.
  public static final int MIN_RELIABILITY = 0;
  public static final int MAX_RELIABILITY = 100;

  @Column(name = "user_id", nullable = false, updatable = false)
  private Long userId;

  @Column(name = "ntrp_self", nullable = false)
  private BigDecimal ntrp;

  // The column is smallint; without this Hibernate expects integer and schema validation fails.
  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(name = "birth_year", nullable = false)
  private int birthYear;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "district_id", nullable = false)
  private District district;

  // The score starts at the top, as the column default does; only adjustReliability changes it.
  @JdbcTypeCode(SqlTypes.SMALLINT)
  @Column(nullable = false)
  private int reliability = MAX_RELIABILITY;

  protected PlayerProfile() {
    // Required by JPA.
  }

  /** The NTRP must already be validated, and the district is the one the data names. */
  public static PlayerProfile create(Long userId, ProfileData data, District district) {
    var profile = new PlayerProfile();
    profile.userId = userId;
    profile.update(data, district);
    return profile;
  }

  /** As {@link #create}. Does not touch the rating. */
  public void update(ProfileData data, District district) {
    this.ntrp = data.ntrp();
    this.birthYear = data.birthYear();
    this.district = district;
  }

  /** Moves the score by the change, which may be negative, and keeps it between 0 and 100. */
  public void adjustReliability(int change) {
    this.reliability = Math.clamp((long) reliability + change, MIN_RELIABILITY, MAX_RELIABILITY);
  }

  public Long getUserId() {
    return userId;
  }

  public BigDecimal getNtrp() {
    return ntrp;
  }

  public int getBirthYear() {
    return birthYear;
  }

  public int getReliability() {
    return reliability;
  }

  public District getDistrict() {
    return district;
  }
}
