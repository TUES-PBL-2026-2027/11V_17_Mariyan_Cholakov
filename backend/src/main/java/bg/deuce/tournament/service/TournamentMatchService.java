package bg.deuce.tournament.service;

import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.Score;
import bg.deuce.match.domain.TournamentResult;
import bg.deuce.match.service.ConfirmationService;
import bg.deuce.match.service.ResultService;
import bg.deuce.tournament.domain.MatchRef;
import bg.deuce.tournament.domain.NotTournamentPlayerException;
import bg.deuce.tournament.domain.Slot;
import bg.deuce.tournament.domain.SlotChange;
import bg.deuce.tournament.domain.SlotRules;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentMatch;
import bg.deuce.tournament.domain.TournamentMatchNotFoundException;
import bg.deuce.tournament.domain.TournamentStateException;
import bg.deuce.tournament.repository.TournamentMatchRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What is done to one drawn match: moving it, a walkover, its score and confirming that score. */
@Service
public class TournamentMatchService {

  private final TournamentAccess access;
  private final TournamentMatchRepository tournamentMatches;
  private final TournamentAdvancer advancer;
  private final ResultService resultService;
  private final ConfirmationService confirmationService;
  private final Clock clock;

  public TournamentMatchService(
      TournamentAccess access,
      TournamentMatchRepository tournamentMatches,
      TournamentAdvancer advancer,
      ResultService resultService,
      ConfirmationService confirmationService,
      Clock clock) {
    this.access = access;
    this.tournamentMatches = tournamentMatches;
    this.advancer = advancer;
    this.resultService = resultService;
    this.confirmationService = confirmationService;
    this.clock = clock;
  }

  /** Only an admin, and only while the match is not decided. It keeps its length. */
  @Transactional
  public void move(Long userId, MatchRef ref, SlotChange change) {
    access.findForManaging(userId, ref.tournamentId()).requireRunning();
    List<TournamentMatch> draw = drawOf(ref.tournamentId());
    TournamentMatch match = find(draw, ref.matchId());
    Instant startsAt = change.startsAt().truncatedTo(ChronoUnit.MICROS);
    SlotRules.requireWithinReach(startsAt, clock.instant());
    Slot slot = match.slot().movedTo(change.courtLabel(), startsAt);
    SlotRules.requireNewTimeAhead(match.slot(), slot, clock.instant());
    SlotRules.requireFits(match, slot, draw);
    match.moveTo(slot);
    try {
      // Flushed now so a taken court surfaces here and not at commit.
      tournamentMatches.saveAndFlush(match);
    } catch (DataIntegrityViolationException e) {
      throw new TournamentStateException("That court is taken at that time");
    }
  }

  /** Only an admin: the given player goes through, with no score and no rating change. */
  @Transactional
  public void walkOver(Long userId, MatchRef ref, Long winnerId) {
    Tournament tournament = access.findForManaging(userId, ref.tournamentId());
    tournament.requireRunning();
    List<TournamentMatch> draw = drawOf(ref.tournamentId());
    TournamentMatch match = find(draw, ref.matchId());
    match.walkOver(winnerId);
    advancer.advance(tournament, draw, match);
  }

  /** One of the two players enters the score, their own side first. */
  @Transactional
  public MatchDetails enterResult(Long callerId, MatchRef ref, Score score) {
    Tournament tournament = access.findForUpdate(callerId, ref.tournamentId());
    tournament.requireRunning();
    TournamentMatch match = find(drawOf(ref.tournamentId()), ref.matchId());
    if (!match.isPlayer(callerId)) {
      throw new NotTournamentPlayerException();
    }
    match.requireNoScore();
    MatchDetails entered =
        resultService.enterTournamentResult(
            new TournamentResult(
                callerId,
                match.opponentOf(callerId),
                tournament.getGroupId(),
                match.slot().startsAt(),
                score));
    match.enterScore(entered.id());
    return entered;
  }

  /**
   * Only an admin. Deliberately not transactional and without the tournament's lock: confirming
   * locks the match first and the tournament second, and must not find rows read before.
   */
  public void confirm(Long userId, MatchRef ref) {
    Tournament tournament = access.find(userId, ref.tournamentId());
    access.requireAdmin(userId, tournament);
    Long enteredId = find(drawOf(ref.tournamentId()), ref.matchId()).getMatchId();
    if (enteredId == null) {
      throw new TournamentStateException("No score waits for this match");
    }
    confirmationService.confirmAsOrganiser(userId, enteredId);
  }

  private List<TournamentMatch> drawOf(Long tournamentId) {
    return tournamentMatches.findByTournamentIdOrderByRoundAscPositionAsc(tournamentId);
  }

  private static TournamentMatch find(List<TournamentMatch> draw, Long matchId) {
    return draw.stream()
        .filter(match -> match.getId().equals(matchId))
        .findFirst()
        .orElseThrow(TournamentMatchNotFoundException::new);
  }
}
