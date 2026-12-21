package bg.deuce.match.domain;

import java.util.List;

/** The players of each side of a match. */
public record MatchSides(List<Long> side1, List<Long> side2) {}
