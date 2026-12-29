package bg.deuce.match.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.match.domain.DueMatch;
import bg.deuce.match.repository.MatchRepository;
import java.time.Instant;
import java.util.List;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;

class AutoConfirmServiceBatchTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  private final MatchRepository matches = mock(MatchRepository.class);
  private final MatchAutoConfirmer confirmer = mock(MatchAutoConfirmer.class);
  private final AutoConfirmService service = new AutoConfirmService(matches, confirmer);

  @Test
  void confirmDue_keepsReadingBatchesUntilNoneAreLeft() {
    dueMatches(1, 2, 3);
    when(confirmer.confirm(anyLong(), any())).thenReturn(true);

    assertThat(service.confirmDue(NOW)).isEqualTo(3);
  }

  @Test
  void confirmDue_matchesAPlayerAnsweredMeanwhile_areNotReadAgain() {
    dueMatches(1, 2);
    when(confirmer.confirm(anyLong(), any())).thenReturn(false);

    assertThat(service.confirmDue(NOW)).isZero();
    verify(confirmer, times(1)).confirm(1L, NOW);
    verify(confirmer, times(1)).confirm(2L, NOW);
  }

  @Test
  void confirmDue_aMatchThatFails_leavesTheRestConfirmed() {
    dueMatches(1, 2, 3);
    when(confirmer.confirm(anyLong(), any())).thenReturn(true);
    when(confirmer.confirm(1L, NOW)).thenThrow(new IllegalStateException("cannot be applied"));

    assertThat(service.confirmDue(NOW)).isEqualTo(2);
  }

  @Test
  void confirmDue_onlyFailingMatches_ends() {
    dueMatches(1, 2, 3, 4);
    when(confirmer.confirm(anyLong(), any())).thenThrow(new IllegalStateException("down"));

    assertThat(service.confirmDue(NOW)).isZero();
    verify(confirmer, times(4)).confirm(anyLong(), any());
  }

  @Test
  void confirmDue_aWholeBatchOfFailingMatches_doesNotBlockTheOnesAfterIt() {
    dueMatches(1, 2, 3);
    when(confirmer.confirm(anyLong(), any())).thenThrow(new IllegalStateException("broken"));
    doReturn(true).when(confirmer).confirm(3L, NOW);

    assertThat(service.confirmDue(NOW)).isEqualTo(1);
  }

  // Batches of two, read on from the given match as the query does, whether or not the matches
  // before it were confirmed.
  private void dueMatches(long... ids) {
    List<DueMatch> due =
        LongStream.of(ids).mapToObj(id -> new DueMatch(id, NOW.minusSeconds(60))).toList();
    when(matches.findDue(any(), any(), any(Pageable.class)))
        .thenAnswer(call -> {
          DueMatch after = call.getArgument(1);
          return due.stream().filter(match -> match.id() > after.id()).limit(2).toList();
        });
  }
}
