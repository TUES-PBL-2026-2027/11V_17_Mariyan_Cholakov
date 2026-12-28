package bg.deuce.match.service;

import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchNotFoundException;
import bg.deuce.match.repository.MatchRepository;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Accepting the score that was entered: by the other side, or by a tournament's organiser. */
@Service
public class ConfirmationService {

  private final MatchRepository matches;
  private final GroupService groupService;
  private final MatchAccess access;
  private final MatchConfirmedPublisher confirmedPublisher;
  private final MatchDetailsAssembler assembler;
  private final Clock clock;

  public ConfirmationService(
      MatchRepository matches,
      GroupService groupService,
      MatchAccess access,
      MatchConfirmedPublisher confirmedPublisher,
      MatchDetailsAssembler assembler,
      Clock clock) {
    this.matches = matches;
    this.groupService = groupService;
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

  /**
   * An admin of the group confirms a tournament score nobody has answered, so a tournament day does
   * not stand still.
   */
  @Transactional
  public void confirmAsOrganiser(Long organiserId, Long matchId) {
    Match match = matches.findByIdForUpdate(matchId).orElseThrow(MatchNotFoundException::new);
    groupService.requireAdmin(organiserId, match.getGroupId());
    match.confirmByOrganiser(organiserId, clock.instant());
    confirmedPublisher.publish(match);
  }
}
