package bg.deuce.match.service;

import bg.deuce.game.domain.PlayedGame;
import bg.deuce.game.service.GameService;
import bg.deuce.group.service.GroupService;
import bg.deuce.match.domain.GameResult;
import bg.deuce.match.domain.GameResultStatus;
import bg.deuce.match.domain.InvalidMatchException;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchFormat;
import bg.deuce.match.domain.MatchSides;
import bg.deuce.match.domain.MatchSource;
import bg.deuce.match.domain.NewMatch;
import bg.deuce.match.domain.PastResult;
import bg.deuce.match.domain.ResultAlreadyEnteredException;
import bg.deuce.match.domain.ResultRules;
import bg.deuce.match.domain.TournamentResult;
import bg.deuce.match.repository.MatchRepository;
import bg.deuce.user.service.ProfileService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Entering the score of a match: after a game, in a tournament, or as an older one of a group. */
@Service
public class ResultService {

  private final MatchRepository matches;
  private final GameService gameService;
  private final GroupService groupService;
  private final ProfileService profileService;
  private final MatchDetailsAssembler assembler;
  private final MatchEventPublisher eventPublisher;
  private final Clock clock;

  public ResultService(
      MatchRepository matches,
      GameService gameService,
      GroupService groupService,
      ProfileService profileService,
      MatchDetailsAssembler assembler,
      MatchEventPublisher eventPublisher,
      Clock clock) {
    this.matches = matches;
    this.gameService = gameService;
    this.groupService = groupService;
    this.profileService = profileService;
    this.assembler = assembler;
    this.eventPublisher = eventPublisher;
    this.clock = clock;
  }

  /**
   * One result per game. The game row stays locked until this transaction ends, so a second player
   * entering at the same moment waits and then finds the result already there.
   */
  @Transactional
  public MatchDetails enterGameResult(Long callerId, Long gameId, GameResult result) {
    Instant now = clock.instant();
    PlayedGame game = gameService.lockAsPlayer(callerId, gameId);
    if (matches.existsByGamePostId(gameId)) {
      throw new ResultAlreadyEnteredException();
    }
    MatchSides sides = ResultRules.sidesOfGameResult(game, result.enteredBy(callerId), now);
    NewMatch entered =
        new NewMatch(
            MatchSource.GAME,
            gameId,
            game.groupId(),
            ResultRules.matchFormatOf(game.format()),
            game.startsAt(),
            callerId,
            sides.side1(),
            sides.side2(),
            result.score());
    Match saved = saveGameMatch(Match.record(entered, now));
    eventPublisher.scoreEntered(saved);
    return assembler.assemble(saved, callerId);
  }

  /** For a player of the game: the match entered for it, or whether they may enter one now. */
  @Transactional(readOnly = true)
  public GameResultStatus statusOf(Long callerId, Long gameId) {
    PlayedGame game = gameService.getAsPlayer(callerId, gameId);
    return matches.findOfGames(List.of(gameId)).stream()
        .findFirst()
        .map(match -> new GameResultStatus(match.matchId(), false))
        .orElseGet(
            () -> new GameResultStatus(null, ResultRules.allowsResult(game, clock.instant())));
  }

  /** Only an admin of the group; the admin need not be one of the players. */
  @Transactional
  public MatchDetails enterPastResult(Long adminId, Long groupId, PastResult result) {
    Instant now = clock.instant();
    groupService.requireAdmin(adminId, groupId);
    ResultRules.requireNotTooOld(result.playedAt(), now);
    List<Long> players = Stream.concat(result.side1().stream(), result.side2().stream()).toList();
    players.forEach(this::requireProfile);
    players.forEach(playerId -> requireMemberOf(groupId, playerId));
    NewMatch entered =
        new NewMatch(
            MatchSource.PAST_RESULT,
            null,
            groupId,
            result.format(),
            result.playedAt(),
            adminId,
            result.side1(),
            result.side2(),
            result.score());
    Match saved = matches.save(Match.record(entered, now));
    eventPublisher.scoreEntered(saved);
    return assembler.assemble(saved, adminId);
  }

  /**
   * The score of a drawn tournament match, returned as the caller sees it. The tournament has
   * checked who the two players are and that the match has no score yet.
   */
  @Transactional
  public MatchDetails enterTournamentResult(TournamentResult result) {
    Instant now = clock.instant();
    NewMatch entered =
        new NewMatch(
            MatchSource.TOURNAMENT,
            null,
            result.groupId(),
            MatchFormat.SINGLES,
            result.playedAt(now),
            result.callerId(),
            List.of(result.callerId()),
            List.of(result.opponentId()),
            result.score());
    Match saved = matches.save(Match.record(entered, now));
    eventPublisher.scoreEntered(saved);
    return assembler.assemble(saved, result.callerId());
  }

  // A player without a profile has no rating; an unknown id has no profile either, so it is a
  // "not found" and not a foreign key error at the insert.
  private void requireProfile(Long userId) {
    profileService.get(userId);
  }

  // The group is known to the caller, who is its admin, so naming the player is no leak: a 400.
  private void requireMemberOf(Long groupId, Long userId) {
    if (!groupService.isMember(userId, groupId)) {
      throw new InvalidMatchException("Every player must be a member of the group");
    }
  }

  private Match saveGameMatch(Match match) {
    try {
      // Flushed now so a clash surfaces here and not at commit.
      return matches.saveAndFlush(match);
    } catch (DataIntegrityViolationException e) {
      // The game lock should make this impossible; the unique game_post_id is the backstop.
      throw new ResultAlreadyEnteredException();
    }
  }
}
