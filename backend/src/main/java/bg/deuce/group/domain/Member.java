package bg.deuce.group.domain;

import java.time.Instant;

public record Member(Long userId, String displayName, GroupRole role, Instant joinedAt) {}
