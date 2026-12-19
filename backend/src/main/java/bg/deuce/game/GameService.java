package bg.deuce.game;

import bg.deuce.club.ClubService;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.group.GroupNotFoundException;
import bg.deuce.group.GroupService;
import java.time.Clock;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Posting and reading games. */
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

  /** A group's game is visible only to the group's members. */
  @Transactional(readOnly = true)
  public GameDetails get(Long userId, Long gameId) {
    var game = games.findById(gameId).orElseThrow(GameNotFoundException::new);
    if (game.getGroupId() != null && !groupService.isMember(userId, game.getGroupId())) {
      throw new GameNotFoundException();
    }
    var club = clubService.getById(game.getClubId());
    return new GameDetails(game, club.getName(), participants.findPlayers(gameId));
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
