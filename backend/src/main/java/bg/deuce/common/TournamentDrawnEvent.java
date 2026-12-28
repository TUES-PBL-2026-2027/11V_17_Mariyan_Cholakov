package bg.deuce.common;

import java.util.List;

/** Published when a tournament's draw is made. */
public record TournamentDrawnEvent(Long tournamentId, List<Long> entrantIds) {}
