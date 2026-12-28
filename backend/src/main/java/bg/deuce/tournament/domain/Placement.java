package bg.deuce.tournament.domain;

/** Where a drawn match goes: its slot, and the match its winner moves to, null when none. */
public record Placement(Slot slot, Long nextMatchId) {}
