package bg.deuce.tournament.domain;

import java.time.LocalDate;

/** A tournament in a group's list. The winner is null until it is finished. */
public record TournamentSummary(
    Long id,
    String name,
    TournamentFormatType format,
    TournamentStatus status,
    LocalDate startsOn,
    int entrantCount,
    boolean entered,
    TournamentPlayer winner) {}
