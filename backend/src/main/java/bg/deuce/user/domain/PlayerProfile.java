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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** What a player tells about themselves: self-rated level, birth year and home district. */
@Entity
@Table(name = "player_profiles")
public class PlayerProfile extends BaseEntity {

  // Same bounds as the CHECK constraint on player_profiles.birth_year.
  public static final int MIN_BIRTH_YEAR = 1930;
  public static final int MAX_BIRTH_YEAR = 2020;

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

  // The "reliability" column is not mapped yet: the database default (100) is all that is needed
  // until the reliability part of the project.

  protected PlayerProfile() {
    // Required by JPA.
  }

  /** The NTRP must already be validated. */
  public static PlayerProfile create(
      Long userId, BigDecimal ntrp, int birthYear, District district) {
    var profile = new PlayerProfile();
    profile.userId = userId;
    profile.update(ntrp, birthYear, district);
    return profile;
  }

  /** The NTRP must already be validated. Does not touch the rating. */
  public void update(BigDecimal ntrp, int birthYear, District district) {
    this.ntrp = ntrp;
    this.birthYear = birthYear;
    this.district = district;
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

  public District getDistrict() {
    return district;
  }
}
