package bg.deuce.match.service;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreDisputedEvent;
import bg.deuce.common.ScoreEnteredEvent;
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

class MatchEventPublisherTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
  private final MatchEventPublisher publisher = new MatchEventPublisher(events);

  @Test
  void scoreEntered_namesThePlayersWhoMayAnswer() {
    publisher.scoreEntered(match());

    verify(events).publishEvent(new ScoreEnteredEvent(null, 1L, List.of(2L)));
  }

  @Test
  void disputed_asksTheSideAcrossFromTheDisputer() {
    publisher.disputed(match(), 2L);

    verify(events).publishEvent(new ScoreDisputedEvent(null, 2L, List.of(1L)));
  }

  @Test
  void disputeAccepted_tellsEveryPlayerButTheOneWhoAccepted() {
    publisher.disputeAccepted(match(), 1L);

    verify(events).publishEvent(new DisputeSettledEvent(null, 1L, List.of(2L)));
  }

  @Test
  void disputeAccepted_byNobody_tellsEveryPlayer() {
    publisher.disputeAccepted(match(), null);

    verify(events).publishEvent(new DisputeSettledEvent(null, null, List.of(1L, 2L)));
  }

  @Test
  void voided_tellsEveryPlayerButTheOneWhoCausedIt() {
    publisher.voided(match(), 2L);

    verify(events).publishEvent(new MatchVoidedEvent(null, List.of(1L)));
  }

  private static Match match() {
    Score score = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));
    return Match.record(
        new NewMatch(
            MatchSource.PAST_RESULT,
            null,
            null,
            MatchFormat.SINGLES,
            NOW.minusSeconds(3600),
            1L,
            List.of(1L),
            List.of(2L),
            score),
        NOW);
  }
}
