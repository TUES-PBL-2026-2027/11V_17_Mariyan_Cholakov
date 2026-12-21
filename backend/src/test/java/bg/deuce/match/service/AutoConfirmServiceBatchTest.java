package bg.deuce.match.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.match.repository.MatchRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;

class AutoConfirmServiceBatchTest {

  private static final Instant NOW = Instant.parse("2026-12-20T10:00:00Z");

  private final MatchRepository matches = mock(MatchRepository.class);
  private final MatchAutoConfirmer confirmer = mock(MatchAutoConfirmer.class);
  private final AutoConfirmService service = new AutoConfirmService(matches, confirmer);

  @Test
  void confirmDue_keepsReadingBatchesUntilNoneAreLeft() {
    when(matches.findDueIds(any(), any(Pageable.class)))
        .thenReturn(List.of(1L, 2L))
        .thenReturn(List.of(3L))
        .thenReturn(List.of());
    when(confirmer.confirm(anyLong(), any())).thenReturn(true);

    assertThat(service.confirmDue(NOW)).isEqualTo(3);
  }

  @Test
  void confirmDue_aBatchThatConfirmsNothing_stopsInsteadOfLooping() {
    when(matches.findDueIds(any(), any(Pageable.class))).thenReturn(List.of(1L, 2L));
    when(confirmer.confirm(anyLong(), any())).thenReturn(false);

    assertThat(service.confirmDue(NOW)).isZero();
    verify(matches, times(1)).findDueIds(any(), any(Pageable.class));
  }

  @Test
  void confirmDue_oneMatchFailing_doesNotStopTheOthers() {
    when(matches.findDueIds(any(), any(Pageable.class)))
        .thenReturn(List.of(1L, 2L, 3L))
        .thenReturn(List.of(2L));
    when(confirmer.confirm(1L, NOW)).thenReturn(true);
    when(confirmer.confirm(2L, NOW)).thenThrow(new IllegalStateException("boom"));
    when(confirmer.confirm(3L, NOW)).thenReturn(true);

    assertThat(service.confirmDue(NOW)).isEqualTo(2);
  }
}
