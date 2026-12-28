package bg.deuce.match.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchFormat;
import bg.deuce.match.domain.MatchSet;
import bg.deuce.match.domain.MatchSource;
import bg.deuce.match.domain.NewMatch;
import bg.deuce.match.domain.Score;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;

class MatchConfirmedPublisherTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  @Test
  void eventOf_doubles_carriesFormatSidesWinnerGamesAndConfirmationTime() {
    var score = Score.of(List.of(MatchSet.of(3, 6), MatchSet.of(4, 6)));
    Match match =
        Match.record(
            new NewMatch(
                MatchSource.PAST_RESULT,
                null,
                null,
                MatchFormat.DOUBLES,
                NOW.minusSeconds(3600),
                1L,
                List.of(4L, 1L),
                List.of(3L, 2L),
                score),
            NOW);
    match.confirm(3L, NOW.plusSeconds(60));

    MatchConfirmedEvent event = MatchConfirmedPublisher.eventOf(match);

    assertThat(event)
        .isEqualTo(
            new MatchConfirmedEvent(
                match.getId(),
                "DOUBLES",
                List.of(1L, 4L),
                List.of(2L, 3L),
                2,
                7,
                12,
                NOW.plusSeconds(60),
                null));
  }

  @Test
  void eventOf_gameMatch_carriesTheGamePostId() {
    Match match =
        Match.record(
            new NewMatch(
                MatchSource.GAME,
                77L,
                null,
                MatchFormat.SINGLES,
                NOW.minusSeconds(3600),
                1L,
                List.of(1L),
                List.of(2L),
                Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)))),
            NOW);
    match.autoConfirm(null, match.getConfirmDeadline());

    assertThat(MatchConfirmedPublisher.eventOf(match).gamePostId()).isEqualTo(77L);
  }

  @Test
  void publish_sendsTheEventOfTheMatch() {
    ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    Match match =
        Match.record(
            new NewMatch(
                MatchSource.PAST_RESULT,
                null,
                null,
                MatchFormat.SINGLES,
                NOW.minusSeconds(3600),
                1L,
                List.of(1L),
                List.of(2L),
                Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)))),
            NOW);
    match.autoConfirm(null, match.getConfirmDeadline());

    new MatchConfirmedPublisher(events).publish(match);

    verify(events).publishEvent(MatchConfirmedPublisher.eventOf(match));
  }
}
