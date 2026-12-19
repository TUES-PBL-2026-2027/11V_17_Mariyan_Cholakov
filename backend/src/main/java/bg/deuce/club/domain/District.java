package bg.deuce.club.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A district of Sofia, the unit players pick as "where I live". */
@Entity
@Table(name = "districts")
public class District extends BaseEntity {

  // The "centre" column (a PostGIS point) is deliberately not mapped: nothing in Java reads it,
  // and the 5 km feed uses it only inside native ST_DWithin queries.
  @Column(nullable = false)
  private String name;

  protected District() {
    // Required by JPA.
  }

  public String getName() {
    return name;
  }
}
