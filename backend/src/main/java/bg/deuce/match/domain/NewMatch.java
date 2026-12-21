package bg.deuce.match.domain;

import java.time.Instant;
import java.util.List;

/** What is entered after a match is played, before {@link Match#record} checks it. */
public record NewMatch(
    MatchSource source,
    Long gamePostId,
    Long groupId,
    MatchFormat format,
    Instant playedAt,
    Long enteredBy,
    List<Long> side1,
    List<Long> side2,
    Score score) {}
