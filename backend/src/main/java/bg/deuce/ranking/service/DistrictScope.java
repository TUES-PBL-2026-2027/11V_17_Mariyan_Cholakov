package bg.deuce.ranking.service;

import bg.deuce.club.service.DistrictService;
import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingKeys;
import org.springframework.stereotype.Component;

/** The players who live in one district; the key is the district id. */
@Component
public class DistrictScope implements RankingScope {

  private static final String CONDITION = "p.district_id = :districtId";

  private final DistrictService districts;

  public DistrictScope(DistrictService districts) {
    this.districts = districts;
  }

  @Override
  public String key() {
    return "district";
  }

  @Override
  public RankingFilter filterFor(Long userId, String key) {
    long districtId = RankingKeys.requireNumber(key);
    // Throws for an id that does not exist, so a typo is an error and not an empty board.
    districts.getById(districtId);
    return RankingFilter.of(CONDITION, "districtId", districtId);
  }
}
