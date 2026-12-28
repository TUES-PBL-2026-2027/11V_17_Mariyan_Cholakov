package bg.deuce.tournament.domain;

import java.time.LocalDate;
import java.util.List;

/** A tournament as one viewer sees it, with its entrants. */
public record TournamentDetails(
    Long id,
    String name,
    TournamentFormatType format,
    TournamentStatus status,
    LocalDate startsOn,
    int entrantCount,
    boolean entered,
    TournamentPlayer winner,
    Long groupId,
    boolean canManage,
    boolean canEnter,
    boolean canDelete,
    boolean full,
    List<Entrant> entrants) {}
