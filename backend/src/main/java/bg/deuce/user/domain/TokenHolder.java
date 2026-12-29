package bg.deuce.user.domain;

/**
 * Whom to issue a token to, with the version read together with whatever proved who they are. Read
 * again later, it could be the version of a change that has just shut that proof out.
 */
public record TokenHolder(Long userId, int tokenVersion) {}
