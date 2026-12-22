package bg.deuce.match.service;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreEnteredEvent;
import bg.deuce.match.domain.DisputeResolution;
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

  private static final Long ADMIN_ID = 9L;
  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
  private final MatchEventPublisher publisher = new MatchEventPublisher(events);

  @Test
  void scoreEntered_namesThePlayersWhoMayAnswer() {
    publisher.scoreEntered(match());

    verify(events).publishEvent(new ScoreEnteredEvent(null, 1L, List.of(2L)));
  }

  @Test
  void disputeResolved_whenTheMatchStillCounts_isASettledDispute() {
    Match match = match();
    match.dispute(2L, NOW);
    match.resolve(null, NOW);

    publisher.disputeResolved(match, DisputeResolution.KEPT_SCORE, ADMIN_ID);

    verify(events)
        .publishEvent(new DisputeSettledEvent(null, ADMIN_ID, List.of(1L, 2L), "KEPT_SCORE"));
  }

  @Test
  void disputeResolved_whenTheMatchWasVoided_isAVoidedMatch() {
    Match match = match();
    match.dispute(2L, NOW);
    match.voidMatch();

    publisher.disputeResolved(match, DisputeResolution.VOIDED, ADMIN_ID);

    verify(events).publishEvent(new MatchVoidedEvent(null, List.of(1L, 2L)));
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
