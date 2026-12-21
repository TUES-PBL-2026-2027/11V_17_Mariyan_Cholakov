package bg.deuce.rating.domain;

/** The scores that go into the rating engine for the two players of one match. */
public record MatchScores(double winner, double loser) {}
