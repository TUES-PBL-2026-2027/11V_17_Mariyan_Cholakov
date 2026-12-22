package bg.deuce.ranking.domain;

import java.time.ZoneId;
import java.util.Set;

/** The numbers behind the leaderboards. */
public final class RankingRules {

  /** The minimum ages a leaderboard is offered for: 35+, 45+ and 55+. */
  public static final Set<Long> AGE_GROUPS = Set.of(35L, 45L, 55L);

  // A player counts as a year older when the year turns in Sofia, not in UTC.
  public static final ZoneId AGE_ZONE = ZoneId.of("Europe/Sofia");

  private RankingRules() {}
}
