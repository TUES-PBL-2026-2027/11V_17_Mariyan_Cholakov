package bg.deuce.rating.domain;

/** The fixed numbers of the Glicko-2 algorithm, as named in Glickman's paper. */
final class Glicko2Rules {

  /** How strongly volatility may change; the paper suggests 0.3 to 1.2, small for steady play. */
  static final double TAU = 0.5;

  /** Convergence tolerance of the volatility iteration. */
  static final double EPSILON = 0.000001;

  /** Converts between the Glicko scale and the internal Glicko-2 scale. */
  static final double SCALE_FACTOR = 173.7178;

  static final double MIDDLE_RATING = 1500;

  /** A new player's deviation; an idle player never becomes more unknown than a new one. */
  static final double MAX_DEVIATION = 350;

  static final double WIN_SCORE = 1;
  static final double LOSS_SCORE = 0;

  /** The 3 in g(phi) = 1 / sqrt(1 + 3 phi^2 / pi^2). */
  static final double G_COEFFICIENT = 3;

  // Plain arithmetic factor in the paper's formulas: 2 in f(x) and the Illinois halving of f(A).
  static final double TWO = 2;

  private Glicko2Rules() {}
}
