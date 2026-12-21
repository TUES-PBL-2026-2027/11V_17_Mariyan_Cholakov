package bg.deuce.match.service;

import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A player from the other side accepting the score that was entered. */
@Service
public class ConfirmationService {

  private final MatchAccess access;
  private final MatchConfirmedPublisher confirmedPublisher;
  private final MatchDetailsAssembler assembler;
  private final Clock clock;

  public ConfirmationService(
      MatchAccess access,
      MatchConfirmedPublisher confirmedPublisher,
      MatchDetailsAssembler assembler,
      Clock clock) {
    this.access = access;
    this.confirmedPublisher = confirmedPublisher;
    this.assembler = assembler;
    this.clock = clock;
  }

  /**
   * The match row is locked, so a confirmation and a dispute at the same moment run one after the
   * other and the second finds the match no longer waiting.
   */
  @Transactional
  public MatchDetails confirm(Long callerId, Long matchId) {
    Match match = access.findForUpdate(callerId, matchId);
    match.confirm(callerId, clock.instant());
    confirmedPublisher.publish(match);
    return assembler.assemble(match, callerId);
  }
}
