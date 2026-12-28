package bg.deuce.club.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A tennis club where games are played. */
@Entity
@Table(name = "clubs")
public class Club extends BaseEntity {

  @Column(nullable = false)
  private String name;

  @Column(nullable = false)
  private String address;

  @Column(name = "clickplay_url")
  private String clickplayUrl;

  @Column(name = "website_url")
  private String websiteUrl;

  // Lazy, and null for clubs whose district is not verified yet.
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "district_id")
  private District district;

  // The "location" column (a PostGIS point) is deliberately not mapped: nothing in Java reads it,
  // and the feed uses it only inside native ST_DWithin queries.

  protected Club() {
    // Required by JPA.
  }

  public String getName() {
    return name;
  }

  public String getAddress() {
    return address;
  }

  public String getClickplayUrl() {
    return clickplayUrl;
  }

  public String getWebsiteUrl() {
    return websiteUrl;
  }

  public District getDistrict() {
    return district;
  }
}
