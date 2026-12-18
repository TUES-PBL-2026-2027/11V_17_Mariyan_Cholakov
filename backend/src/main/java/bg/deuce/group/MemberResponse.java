package bg.deuce.group;

import java.time.Instant;

public record MemberResponse(Long userId, String displayName, GroupRole role, Instant joinedAt) {}
