package bg.deuce.tournament.domain;

import java.time.Instant;

/** The court and start an admin moves a match to. */
public record SlotChange(String courtLabel, Instant startsAt) {}
