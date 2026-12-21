package bg.deuce.reliability.service;

import bg.deuce.game.domain.PlayedGame;
import bg.deuce.game.service.GameService;
import bg.deuce.match.service.MatchQueryService;
import bg.deuce.reliability.domain.NoShowAlreadyReportedException;
import bg.deuce.reliability.domain.NoShowNotAllowedException;
import bg.deuce.reliability.domain.NoShowReport;
import bg.deuce.reliability.domain.ReliabilityChange;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A player reporting that another did not turn up to a game. */
@Service
public class NoShowService {

  private final GameService gameService;
  private final MatchQueryService matchService;
  private final ReliabilityLedger ledger;
  private final Clock clock;

  public NoShowService(
      GameService gameService,
      MatchQueryService matchService,
      ReliabilityLedger ledger,
      Clock clock) {
    this.gameService = gameService;
    this.matchService = matchService;
    this.ledger = ledger;
    this.clock = clock;
  }

  /**
   * The game stays locked until the end of the transaction, so two reports of the same player at
   * once run one after the other and the second finds the first. The reporter must be in the game;
   * anyone else gets the same "not found" as for a missing game.
   */
  @Transactional
  public ReliabilityChange report(Long reporterId, Long gameId, Long reportedId) {
    PlayedGame game = gameService.lockAsPlayer(reporterId, gameId);
    new NoShowReport(reporterId, reportedId, game).requireAllowed(clock.instant());
    // A result for the game proves its players met, whatever state the result is in.
    if (matchService.hasResultForGame(gameId)) {
      throw new NoShowNotAllowedException("A result was entered for this game, so it was played");
    }
    ReliabilityChange change = ReliabilityChange.noShow(reportedId, gameId, reporterId);
    if (ledger.isRecorded(change)) {
      throw new NoShowAlreadyReportedException();
    }
    ledger.record(change);
    return change;
  }
}
