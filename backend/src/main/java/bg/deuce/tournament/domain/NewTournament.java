package bg.deuce.tournament.domain;

import java.time.LocalDate;

/** What an admin gives to create a tournament. */
public record NewTournament(
    Long groupId, String name, TournamentFormatType format, LocalDate startsOn, Long createdBy) {}
