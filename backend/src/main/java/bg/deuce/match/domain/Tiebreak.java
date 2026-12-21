package bg.deuce.match.domain;

/** The points of a tiebreak, side 1's first. Whether they are possible is the set's check. */
public record Tiebreak(int points1, int points2) {}
