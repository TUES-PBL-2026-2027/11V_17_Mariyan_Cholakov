package bg.deuce.ranking.service;

import bg.deuce.ranking.domain.RankingFilter;
import org.springframework.stereotype.Component;

/** Every ranked player in the city. The key means nothing here. */
@Component
public class CityScope implements RankingScope {

  private static final String CONDITION = "TRUE";

  @Override
  public String key() {
    return "city";
  }

  @Override
  public RankingFilter filterFor(Long userId, String key) {
    return RankingFilter.of(CONDITION);
  }
}
