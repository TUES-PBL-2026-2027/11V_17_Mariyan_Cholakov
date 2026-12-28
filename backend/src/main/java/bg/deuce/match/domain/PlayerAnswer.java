package bg.deuce.match.domain;

import java.time.Instant;

/** Which player answered a proposed score, and when. */
public record PlayerAnswer(Long userId, Instant at) {}
