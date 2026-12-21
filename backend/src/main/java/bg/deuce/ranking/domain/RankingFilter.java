package bg.deuce.ranking.domain;

import java.util.Map;

/**
 * Which players a scope ranks: a SQL condition over the aliases {@code r} (ratings), {@code u}
 * (users) and {@code p} (player_profiles), and the values it names. The condition is a constant of
 * the scope and never built from a request; every value travels as a bound parameter.
 */
public record RankingFilter(String condition, Map<String, Object> parameters) {

  /** A condition without values. */
  public static RankingFilter of(String condition) {
    return new RankingFilter(condition, Map.of());
  }

  /** A condition with one named value. */
  public static RankingFilter of(String condition, String name, Object value) {
    return new RankingFilter(condition, Map.of(name, value));
  }
}
