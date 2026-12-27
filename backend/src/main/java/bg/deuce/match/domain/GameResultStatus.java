package bg.deuce.match.domain;

/**
 * What a player of a game can do about its result: open the match entered for it, whose id is null
 * when there is none, or enter one.
 */
public record GameResultStatus(Long matchId, boolean canEnterResult) {}
