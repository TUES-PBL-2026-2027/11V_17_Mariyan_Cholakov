package bg.deuce.ranking.service;

import bg.deuce.ranking.domain.RankingFilter;
import bg.deuce.ranking.domain.RankingKeys;
import bg.deuce.ranking.domain.RankingRules;
import java.time.Clock;
import java.time.LocalDate;
import org.springframework.stereotype.Component;

/** The players who are at least a given age this year; the key is 35, 45 or 55. */
@Component
public class AgeGroupScope implements RankingScope {

  // Only the birth year is known, so a player counts as their age for the whole calendar year.
  private static final String CONDITION = "p.birth_year <= :maxBirthYear";

  private final Clock clock;

  public AgeGroupScope(Clock clock) {
    this.clock = clock;
  }

  @Override
  public String key() {
    return "age";
  }

  @Override
  public RankingFilter filterFor(Long userId, String key) {
    long minimumAge = RankingKeys.requireAgeGroup(key);
    int thisYear = LocalDate.now(clock.withZone(RankingRules.AGE_ZONE)).getYear();
    return RankingFilter.of(CONDITION, "maxBirthYear", Math.toIntExact(thisYear - minimumAge));
  }
}
