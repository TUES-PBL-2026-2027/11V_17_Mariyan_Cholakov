package bg.deuce.game.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.club.domain.Club;
import bg.deuce.club.service.ClubService;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.game.domain.GameDetails;
import bg.deuce.game.domain.GameFormat;
import bg.deuce.game.domain.GamePost;
import bg.deuce.game.domain.NewGame;
import bg.deuce.game.domain.ShareCodeUnavailableException;
import bg.deuce.game.repository.GameParticipantRepository;
import bg.deuce.game.repository.GamePostRepository;
import bg.deuce.group.service.GroupService;
import bg.deuce.user.service.ProfileService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class GameServiceTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");
  private static final NewGame GAME =
      new NewGame(
          1L,
          null,
          GameFormat.SINGLES,
          NOW.plusSeconds(3600),
          NOW.plusSeconds(7200),
          new BigDecimal("3.0"),
          new BigDecimal("4.0"),
          false,
          null);

  private final GamePostRepository games = mock(GamePostRepository.class);
  private final GameParticipantRepository participants = mock(GameParticipantRepository.class);
  private final ClubService clubService = mock(ClubService.class);
  private final InviteCodeGenerator codes = mock(InviteCodeGenerator.class);
  private GameService service;

  @BeforeEach
  void setUp() {
    service =
        new GameService(
            games,
            participants,
            mock(GroupService.class),
            clubService,
            mock(ProfileService.class),
            codes,
            Clock.fixed(NOW, ZoneOffset.UTC));
    when(clubService.getById(1L)).thenReturn(mock(Club.class));
    when(games.saveAndFlush(any(GamePost.class))).thenAnswer(call -> call.getArgument(0));
  }

  @Test
  void create_codeTakenOnce_retriesWithNextCode() {
    when(codes.next()).thenReturn("TAKEN00000", "FREE000000");
    when(games.existsByShareCode("TAKEN00000")).thenReturn(true);

    GameDetails details = service.create(7L, GAME);

    assertThat(details.shareCode()).isEqualTo("FREE000000");
    verify(codes, times(2)).next();
  }

  @Test
  void create_everyCodeTaken_failsAndSavesNothing() {
    when(codes.next()).thenReturn("TAKEN00000");
    when(games.existsByShareCode(any())).thenReturn(true);

    assertThatThrownBy(() -> service.create(7L, GAME))
        .isInstanceOf(ShareCodeUnavailableException.class);
    verify(codes, times(GameService.MAX_CODE_ATTEMPTS)).next();
    verify(games, never()).saveAndFlush(any());
  }

  @Test
  void create_codeTakenInTheRaceWindow_failsWithShareCodeUnavailable() {
    when(codes.next()).thenReturn("FREE000000");
    when(games.saveAndFlush(any(GamePost.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate"));

    assertThatThrownBy(() -> service.create(7L, GAME))
        .isInstanceOf(ShareCodeUnavailableException.class);
    verify(participants, never()).save(any());
  }
}
