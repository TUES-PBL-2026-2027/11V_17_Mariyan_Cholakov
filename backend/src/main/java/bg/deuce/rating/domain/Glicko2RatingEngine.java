package bg.deuce.rating.domain;

import java.util.List;

/** The Glicko-2 algorithm, steps 1 to 8 of Glickman's "Example of the Glicko-2 system". */
public class Glicko2RatingEngine implements RatingEngine {

  @Override
  public Glicko2Rating rate(Glicko2Rating player, List<GameOutcome> outcomes) {
    Glicko2Rating result = outcomes.isEmpty() ? withoutGames(player) : afterGames(player, outcomes);
    return capDeviation(result);
  }

  private Glicko2Rating withoutGames(Glicko2Rating player) {
    double phi = toInternalDeviation(player.deviation());
    double grown = grownDeviation(phi, player.volatility());
    return new Glicko2Rating(player.rating(), toGlickoDeviation(grown), player.volatility());
  }

  private Glicko2Rating afterGames(Glicko2Rating player, List<GameOutcome> outcomes) {
    double mu = toInternalRating(player.rating());
    double phi = toInternalDeviation(player.deviation());
    Estimate estimate = estimate(mu, outcomes);
    double volatility = newVolatility(phi, player.volatility(), estimate);
    double newPhi = newDeviation(grownDeviation(phi, volatility), estimate.variance());
    double newMu = mu + newPhi * newPhi * estimate.scoreError();
    return new Glicko2Rating(toGlickoRating(newMu), toGlickoDeviation(newPhi), volatility);
  }

  /** Steps 3 and 4: the estimated variance v and the sum that Delta is built from. */
  private Estimate estimate(double mu, List<GameOutcome> outcomes) {
    double inverseVariance = 0;
    double scoreError = 0;
    for (GameOutcome outcome : outcomes) {
      Glicko2Rating opponent = outcome.opponent();
      double g = g(toInternalDeviation(opponent.deviation()));
      double expected = expectedScore(mu, toInternalRating(opponent.rating()), g);
      inverseVariance += g * g * expected * (1 - expected);
      scoreError += g * (outcome.score() - expected);
    }
    return new Estimate(1 / inverseVariance, scoreError);
  }

  private double g(double phi) {
    return 1 / Math.sqrt(1 + Glicko2Rules.G_COEFFICIENT * phi * phi / (Math.PI * Math.PI));
  }

  private double expectedScore(double mu, double opponentMu, double opponentG) {
    return 1 / (1 + Math.exp(-opponentG * (mu - opponentMu)));
  }

  /** Step 5: the new volatility, found with the Illinois algorithm. */
  private double newVolatility(double phi, double volatility, Estimate estimate) {
    double delta = estimate.variance() * estimate.scoreError();
    double a = Math.log(volatility * volatility);
    VolatilityEquation equation =
        new VolatilityEquation(phi * phi, estimate.variance(), delta * delta, a);
    Bracket bracket = initialBracket(equation);
    while (bracket.isWiderThanTolerance()) {
      bracket = bracket.narrowed(equation);
    }
    return Math.exp(bracket.a() / Glicko2Rules.TWO);
  }

  private Bracket initialBracket(VolatilityEquation equation) {
    double a = equation.logVolatility();
    double b = lowerStart(equation);
    return new Bracket(a, equation.f(a), b, equation.f(b));
  }

  private double lowerStart(VolatilityEquation equation) {
    double excess = equation.deltaSquared() - equation.phiSquared() - equation.variance();
    if (excess > 0) {
      return Math.log(excess);
    }
    int steps = 1;
    while (equation.f(equation.logVolatility() - steps * Glicko2Rules.TAU) < 0) {
      steps++;
    }
    return equation.logVolatility() - steps * Glicko2Rules.TAU;
  }

  /** Step 6: the deviation before the period grows by the volatility. */
  private double grownDeviation(double phi, double volatility) {
    return Math.sqrt(phi * phi + volatility * volatility);
  }

  /** Step 7: the new deviation once the games are taken into account. */
  private double newDeviation(double grownDeviation, double variance) {
    return 1 / Math.sqrt(1 / (grownDeviation * grownDeviation) + 1 / variance);
  }

  private Glicko2Rating capDeviation(Glicko2Rating rating) {
    double capped = Math.min(rating.deviation(), Glicko2Rules.MAX_DEVIATION);
    return new Glicko2Rating(rating.rating(), capped, rating.volatility());
  }

  private double toInternalRating(double rating) {
    return (rating - Glicko2Rules.MIDDLE_RATING) / Glicko2Rules.SCALE_FACTOR;
  }

  private double toInternalDeviation(double deviation) {
    return deviation / Glicko2Rules.SCALE_FACTOR;
  }

  private double toGlickoRating(double mu) {
    return mu * Glicko2Rules.SCALE_FACTOR + Glicko2Rules.MIDDLE_RATING;
  }

  private double toGlickoDeviation(double phi) {
    return phi * Glicko2Rules.SCALE_FACTOR;
  }

  /** The estimated variance v and the sum of g(phi_j) * (s_j - E_j) over the games. */
  private record Estimate(double variance, double scoreError) {}

  /** The function f(x) of step 5, whose root gives the new volatility. */
  private record VolatilityEquation(
      double phiSquared, double variance, double deltaSquared, double logVolatility) {

    double f(double x) {
      double exp = Math.exp(x);
      double total = phiSquared + variance + exp;
      double drift = exp * (deltaSquared - total) / (Glicko2Rules.TWO * total * total);
      return drift - (x - logVolatility) / (Glicko2Rules.TAU * Glicko2Rules.TAU);
    }
  }

  /** The interval [A, B] of the Illinois algorithm, with f already evaluated at both ends. */
  private record Bracket(double a, double fa, double b, double fb) {

    boolean isWiderThanTolerance() {
      return Math.abs(b - a) > Glicko2Rules.EPSILON;
    }

    Bracket narrowed(VolatilityEquation equation) {
      double c = a + (a - b) * fa / (fb - fa);
      double fc = equation.f(c);
      if (fc * fb <= 0) {
        return new Bracket(b, fb, c, fc);
      }
      return new Bracket(a, fa / Glicko2Rules.TWO, c, fc);
    }
  }
}
