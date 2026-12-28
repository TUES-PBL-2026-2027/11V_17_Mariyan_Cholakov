package bg.deuce.tournament.service;

import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import bg.deuce.tournament.repository.TournamentRepository;
import java.util.List;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Follows the matches of tournaments. It runs in the transaction that changes the match, so a match
 * never counts without its tournament moving on. The match is locked by then, so the tournament is
 * always locked second. Matches of no tournament are left alone.
 */
@Component
public class TournamentProgress {

  private final TournamentRepository tournaments;
  private final TournamentMatchRepository tournamentMatches;
  private final TournamentAdvancer advancer;

  public TournamentProgress(
      TournamentRepository tournaments,
      TournamentMatchRepository tournamentMatches,
      TournamentAdvancer advancer) {
    this.tournaments = tournaments;
    this.tournamentMatches = tournamentMatches;
    this.advancer = advancer;
  }

  @EventListener
  @Transactional
  public void onMatchConfirmed(MatchConfirmedEvent event) {
    tournamentMatches
        .findTournamentIdByMatchId(event.matchId())
        .ifPresent(id -> recordWinner(id, event));
  }

  @EventListener
  @Transactional
  public void onMatchVoided(MatchVoidedEvent event) {
    tournamentMatches
        .findTournamentIdByMatchId(event.matchId())
        .ifPresent(id -> freeMatch(id, event.matchId()));
  }

  private void recordWinner(Long tournamentId, MatchConfirmedEvent event) {
    Tournament tournament = tournaments.findByIdForUpdate(tournamentId).orElseThrow();
    List<TournamentMatch> draw = drawOf(tournamentId);
    TournamentMatch played = playedAs(draw, event.matchId());
    // By user id: side 1 is whoever entered the score, not the first player of the draw.
    played.decide(event.winners().getFirst());
    advancer.advance(tournament, draw, played);
  }

  private void freeMatch(Long tournamentId, Long matchId) {
    tournaments.findByIdForUpdate(tournamentId).orElseThrow();
    playedAs(drawOf(tournamentId), matchId).dropScore();
  }

  private List<TournamentMatch> drawOf(Long tournamentId) {
    return tournamentMatches.findByTournamentIdOrderByRoundAscPositionAsc(tournamentId);
  }

  // It was found by this match id, and only the match's own transaction can take that away.
  private static TournamentMatch playedAs(List<TournamentMatch> draw, Long matchId) {
    return draw.stream()
        .filter(match -> matchId.equals(match.getMatchId()))
        .findFirst()
        .orElseThrow();
  }
}
