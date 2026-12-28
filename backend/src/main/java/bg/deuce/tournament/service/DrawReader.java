package bg.deuce.tournament.service;

import bg.deuce.match.domain.SetScore;
import bg.deuce.match.domain.TournamentScore;
import bg.deuce.match.service.MatchQueryService;
import bg.deuce.tournament.domain.DecidedMatches;
import bg.deuce.tournament.domain.TournamentEntry;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.repository.TournamentEntryRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Gathers the seeds and entered scores that go with the matches of a draw. */
@Component
public class DrawReader {

  private final TournamentEntryRepository entries;
  private final MatchQueryService matchQueries;

  public DrawReader(TournamentEntryRepository entries, MatchQueryService matchQueries) {
    this.entries = entries;
    this.matchQueries = matchQueries;
  }

  /** The entered scores by match id. */
  Map<Long, TournamentScore> scoresOf(List<TournamentMatch> matches) {
    return matchQueries.tournamentScores(
        matches.stream().map(TournamentMatch::getMatchId).filter(Objects::nonNull).toList());
  }

  /** The entered scores the user may open. */
  Set<Long> openableBy(Long userId, Map<Long, TournamentScore> scores) {
    return matchQueries.visibleIds(userId, scores.keySet());
  }

  /** The draw must have been made, so every entry has its seed. */
  DecidedMatches read(
      Long tournamentId, List<TournamentMatch> matches, Map<Long, TournamentScore> scores) {
    Map<Long, Integer> seeds =
        entries.findByTournamentIdOrderByCreatedAtAscIdAsc(tournamentId).stream()
            .collect(Collectors.toMap(TournamentEntry::getUserId, TournamentEntry::getSeed));
    Map<Long, List<SetScore>> sets =
        matches.stream()
            .filter(match -> match.getMatchId() != null)
            .collect(
                Collectors.toMap(
                    TournamentMatch::getId,
                    match -> scores.get(match.getMatchId()).setsFrom(match.getPlayer1Id())));
    return new DecidedMatches(matches, seeds, sets);
  }
}
