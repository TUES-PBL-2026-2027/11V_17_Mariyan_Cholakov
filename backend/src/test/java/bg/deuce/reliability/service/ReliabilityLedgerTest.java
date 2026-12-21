package bg.deuce.reliability.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.reliability.domain.ReliabilityChange;
import bg.deuce.reliability.domain.ReliabilityEvent;
import bg.deuce.reliability.domain.ReliabilityKind;
import bg.deuce.reliability.repository.ReliabilityEventRepository;
import bg.deuce.user.service.ProfileService;
import org.junit.jupiter.api.Test;

class ReliabilityLedgerTest {

  private static final ReliabilityChange CHANGE = ReliabilityChange.lateCancel(1L, 2L);

  private final ReliabilityEventRepository events = mock(ReliabilityEventRepository.class);
  private final ProfileService profiles = mock(ProfileService.class);
  private final ReliabilityLedger ledger = new ReliabilityLedger(events, profiles);

  @Test
  void record_newChange_movesTheScoreAndSavesTheEvent() {
    when(profiles.adjustReliability(1L, ReliabilityKind.LATE_CANCEL.change())).thenReturn(true);

    ledger.record(CHANGE);

    verify(events).save(any(ReliabilityEvent.class));
  }

  @Test
  void record_alreadyRecorded_changesNothing() {
    when(events.existsByUserIdAndGamePostIdAndKind(1L, 2L, ReliabilityKind.LATE_CANCEL))
        .thenReturn(true);

    ledger.record(CHANGE);

    verify(profiles, never()).adjustReliability(any(), anyInt());
    verify(events, never()).save(any());
  }

  @Test
  void record_playerWithoutProfile_isSkippedQuietly() {
    when(profiles.adjustReliability(1L, ReliabilityKind.LATE_CANCEL.change())).thenReturn(false);

    ledger.record(CHANGE);

    verify(events, never()).save(any());
  }
}
