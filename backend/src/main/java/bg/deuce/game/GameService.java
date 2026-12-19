package bg.deuce.game;

import bg.deuce.club.ClubService;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.group.GroupNotFoundException;
import bg.deuce.group.GroupService;
import java.time.Clock;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Posting, reading, joining, leaving and cancelling games. */
@Service
public class GameService {

  static final int MAX_CODE_ATTEMPTS = 5;

  private final GamePostRepository games;
  private final GameParticipantRepository participants;
  private final GroupService groupService;
  private final ClubService clubService;
  private final InviteCodeGenerator codes;
  private final Clock clock;

  public GameService(
      GamePostRepository games,
      GameParticipantRepository participants,
      GroupService groupService,
      ClubService clubService,
      InviteCodeGenerator codes,
      Clock clock) {
    this.games = games;
    this.participants = participants;
    this.groupService = groupService;
    this.clubService = clubService;
    this.codes = codes;
    this.clock = clock;
  }

  /** The author is the first player, saved in the same transaction as the game. */
  @Transactional
  public GameDetails create(Long authorId, NewGame requested) {
    var newGame = GameRules.check(requested, clock.instant());
    if (newGame.groupId() != null && !groupService.isMember(authorId, newGame.groupId())) {
      throw new GroupNotFoundException();
    }
    var club = clubService.getById(newGame.clubId());
    var game = save(GamePost.open(authorId, freeShareCode(), newGame));
    participants.save(GameParticipant.of(game.getId(), authorId));
    return new GameDetails(game, club.getName(), participants.findPlayers(game.getId()));
  }

  @Transactional(readOnly = true)
  public GameDetails get(Long userId, Long gameId) {
    var game = games.findById(gameId).orElseThrow(GameNotFoundException::new);
    requireVisible(game, userId);
    return details(game);
  }

  @Transactional
  public GameDetails join(Long userId, Long gameId) {
    var game = lockVisible(userId, gameId);
    var existing = participants.findByGamePostIdAndUserId(gameId, userId);
    game.join(
        existing.filter(GameParticipant::isActive).isPresent(),
        participants.countByGamePostIdAndLeftAtIsNull(gameId),
        clock.instant());
    existing.ifPresentOrElse(
        GameParticipant::rejoin, () -> participants.save(GameParticipant.of(gameId, userId)));
    return details(game);
  }

  @Transactional
  public GameDetails leave(Long userId, Long gameId) {
    var game = lockVisible(userId, gameId);
    var active =
        participants.findByGamePostIdAndUserId(gameId, userId).filter(GameParticipant::isActive);
    var now = clock.instant();
    game.leave(userId, active.isPresent(), now);
    active.ifPresent(participant -> participant.leave(now));
    return details(game);
  }

  @Transactional
  public GameDetails cancel(Long userId, Long gameId) {
    var game = lockVisible(userId, gameId);
    game.cancel(userId, clock.instant());
    return details(game);
  }

  private GamePost lockVisible(Long userId, Long gameId) {
    var game = games.findByIdForUpdate(gameId).orElseThrow(GameNotFoundException::new);
    requireVisible(game, userId);
    return game;
  }

  // A group's game is visible to the group's members and to those already playing in it, so someone
  // removed from the group can still leave or cancel. Others get the same "not found" as for a
  // missing game.
  private void requireVisible(GamePost game, Long userId) {
    if (game.getGroupId() != null
        && !groupService.isMember(userId, game.getGroupId())
        && !isPlaying(userId, game.getId())) {
      throw new GameNotFoundException();
    }
  }

  private boolean isPlaying(Long userId, Long gameId) {
    return participants
        .findByGamePostIdAndUserId(gameId, userId)
        .filter(GameParticipant::isActive)
        .isPresent();
  }

  private GameDetails details(GamePost game) {
    var club = clubService.getById(game.getClubId());
    return new GameDetails(game, club.getName(), participants.findPlayers(game.getId()));
  }

  private GamePost save(GamePost game) {
    try {
      return games.saveAndFlush(game);
    } catch (DataIntegrityViolationException e) {
      // Another game took the same code between the free-code check and the insert.
      throw new ShareCodeUnavailableException();
    }
  }

  // Checked before saving, because a failed insert would abort the whole transaction.
  private String freeShareCode() {
    for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      String code = codes.next();
      if (!games.existsByShareCode(code)) {
        return code;
      }
    }
    throw new ShareCodeUnavailableException();
  }
}
