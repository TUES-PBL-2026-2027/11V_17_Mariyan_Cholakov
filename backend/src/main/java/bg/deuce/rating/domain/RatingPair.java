package bg.deuce.rating.domain;

/** The Glicko-2 values of the two players of one match, winner first. */
public record RatingPair(Glicko2Rating winner, Glicko2Rating loser) {}
