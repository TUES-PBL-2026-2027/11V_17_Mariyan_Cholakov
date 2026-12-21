package bg.deuce.match.domain;

import java.time.Instant;
import java.util.List;

/** An older match a group admin enters, with the players of both sides. */
public record PastResult(
    MatchFormat format, Instant playedAt, List<Long> side1, List<Long> side2, Score score) {}
