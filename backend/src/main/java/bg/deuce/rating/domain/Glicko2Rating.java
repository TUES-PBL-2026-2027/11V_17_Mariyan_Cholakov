package bg.deuce.rating.domain;

/** Glicko-2 values on the familiar Glicko scale: rating around 1500, deviation up to 350. */
public record Glicko2Rating(double rating, double deviation, double volatility) {}
