package bg.deuce.game.service;

import bg.deuce.club.domain.Club;
import bg.deuce.club.service.ClubService;
import bg.deuce.common.GameCancelledEvent;
import bg.deuce.common.GameJoinedEvent;
import bg.deuce.common.GameLeftEvent;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.game.domain.GameDetails;
import bg.deuce.game.domain.GameNotFoundException;
import bg.deuce.game.domain.GameParticipant;
import bg.deuce.game.domain.GamePost;
import bg.deuce.game.domain.GameRules;
import bg.deuce.game.domain.NewGame;
import bg.deuce.game.domain.OverlappingGameException;
import bg.deuce.game.domain.PlayedGame;
import bg.deuce.game.domain.Player;
import bg.deuce.game.domain.ShareCode;
import bg.deuce.game.domain.ShareCodeUnavailableException;
import bg.deuce.game.repository.GameParticipantRepository;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.group.domain.GroupNotFoundException;
import bg.deuce.group.service.GroupService;
import bg.deuce.user.service.ProfileService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Posting, reading, joining, leaving and cancelling games, and the author's changes to one. */
@Service
public class GameService {

  static final int MAX_CODE_ATTEMPTS = 5;

  private final GamePostRepository games;
  private final GameParticipantRepository participants;
  private final GroupService groupService;
  private final ClubService clubService;
  private final ProfileService profileService;
  private final InviteCodeGenerator codes;
  private final Clock clock;
  private final ApplicationEventPublisher events;

  public GameService(
      GamePostRepository games,
      GameParticipantRepository participants,
      GroupService groupService,
      ClubService clubService,
      ProfileService profileService,
      InviteCodeGenerator codes,
      Clock clock,
      ApplicationEventPublisher events) {
    this.games = games;
    this.participants = participants;
    this.groupService = groupService;
    this.clubService = clubService;
    this.profileService = profileService;
    this.codes = codes;
    this.clock = clock;
    this.events = events;
  }

  /** The author is the first player, saved in the same transaction as the game. */
  @Transactional
  public GameDetails create(Long authorId, NewGame requested) {
    NewGame newGame = GameRules.check(requested, clock.instant());
    requireProfile(authorId);
    if (newGame.groupId() != null && !groupService.isMember(authorId, newGame.groupId())) {
      throw new GroupNotFoundException();
    }
    Club club = clubService.getById(newGame.clubId());
    requireFree(authorId, newGame.startsAt(), newGame.endsAt());
    GamePost game = save(GamePost.open(authorId, freeShareCode(), newGame));
    participants.save(GameParticipant.of(game.getId(), authorId));
    return GameDetails.of(game, club.getName(), participants.findPlayers(game.getId()));
  }

  @Transactional(readOnly = true)
  public GameDetails get(Long userId, Long gameId) {
    GamePost game = games.findById(gameId).orElseThrow(GameNotFoundException::new);
    requireVisible(game, userId);
    return details(game);
  }

  /** Same as {@link #get}, for the game behind a share link. */
  @Transactional(readOnly = true)
  public GameDetails getByShareCode(Long userId, String shareCode) {
    ShareCode.requirePossible(shareCode);
    GamePost game = games.findByShareCode(shareCode).orElseThrow(GameNotFoundException::new);
    requireVisible(game, userId);
    return details(game);
  }

  @Transactional
  public GameDetails join(Long userId, Long gameId) {
    GamePost game = lockVisible(userId, gameId);
    requireProfile(userId);
    Optional<GameParticipant> existing = participants.findByGamePostIdAndUserId(gameId, userId);
    game.join(
        existing.filter(GameParticipant::isActive).isPresent(),
        participants.countByGamePostIdAndLeftAtIsNull(gameId),
        clock.instant());
    requireFree(userId, game.getStartsAt(), game.getEndsAt());
    existing.ifPresentOrElse(
        GameParticipant::rejoin, () -> participants.save(GameParticipant.of(gameId, userId)));
    events.publishEvent(new GameJoinedEvent(gameId, game.getAuthorId(), userId));
    return details(game);
  }

  @Transactional
  public GameDetails leave(Long userId, Long gameId) {
    GamePost game = lockVisible(userId, gameId);
    Optional<GameParticipant> active =
        participants.findByGamePostIdAndUserId(gameId, userId).filter(GameParticipant::isActive);
    Instant now = clock.instant();
    game.leave(userId, active.isPresent(), now);
    active.ifPresent(participant -> participant.leave(now));
    events.publishEvent(
        new GameLeftEvent(userId, gameId, game.getAuthorId(), game.getStartsAt(), now));
    return details(game);
  }

  @Transactional
  public GameDetails cancel(Long userId, Long gameId) {
    GamePost game = lockVisible(userId, gameId);
    Instant now = clock.instant();
    game.cancel(userId, now);
    List<Long> others = participants.findOtherPlayerIds(gameId, userId);
    events.publishEvent(new GameCancelledEvent(userId, gameId, game.getStartsAt(), now, others));
    return details(game);
  }

  @Transactional
  public GameDetails setCourtBooked(Long userId, Long gameId, boolean booked) {
    GamePost game = lockVisible(userId, gameId);
    game.markCourtBooked(userId, booked, clock.instant());
    return details(game);
  }

  /**
   * Locks the game for the rest of the caller's transaction and returns it, so two players cannot
   * enter a result or report a no-show for it at once. Only someone playing in it may; anyone else
   * gets the same "not found" as for a missing game.
   */
  @Transactional
  public PlayedGame lockAsPlayer(Long userId, Long gameId) {
    return asPlayer(userId, games.findByIdForUpdate(gameId));
  }

  /** Same as {@link #lockAsPlayer}, only to look at the game: nothing is locked. */
  @Transactional(readOnly = true)
  public PlayedGame getAsPlayer(Long userId, Long gameId) {
    return asPlayer(userId, games.findById(gameId));
  }

  private PlayedGame asPlayer(Long userId, Optional<GamePost> found) {
    GamePost game = found.orElseThrow(GameNotFoundException::new);
    PlayedGame played =
        PlayedGame.of(
            game, participants.findPlayers(game.getId()).stream().map(Player::userId).toList());
    if (!played.hasPlayer(userId)) {
      throw new GameNotFoundException();
    }
    return played;
  }

  // A player without a profile has no rating, so a match of theirs could not be rated.
  private void requireProfile(Long userId) {
    profileService.get(userId);
  }

  private void requireFree(Long userId, Instant startsAt, Instant endsAt) {
    participants.lockPlayer(userId);
    if (participants.isBusy(userId, startsAt, endsAt)) {
      throw new OverlappingGameException();
    }
  }

  private GamePost lockVisible(Long userId, Long gameId) {
    GamePost game = games.findByIdForUpdate(gameId).orElseThrow(GameNotFoundException::new);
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
    Club club = clubService.getById(game.getClubId());
    return GameDetails.of(game, club.getName(), participants.findPlayers(game.getId()));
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
