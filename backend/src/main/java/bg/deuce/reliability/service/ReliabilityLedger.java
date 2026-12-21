package bg.deuce.reliability.service;

import bg.deuce.reliability.domain.ReliabilityChange;
import bg.deuce.reliability.domain.ReliabilityEvent;
import bg.deuce.reliability.repository.ReliabilityEventRepository;
import bg.deuce.user.service.ProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records a score change and applies it. The event row and the new score are saved in the caller's
 * transaction, so one never exists without the other.
 */
@Service
public class ReliabilityLedger {

  private final ReliabilityEventRepository events;
  private final ProfileService profileService;

  public ReliabilityLedger(ReliabilityEventRepository events, ProfileService profileService) {
    this.events = events;
    this.profileService = profileService;
  }

  /** Whether this player's change for this game and kind was recorded before. */
  @Transactional(readOnly = true)
  public boolean isRecorded(ReliabilityChange change) {
    return events.existsByUserIdAndGamePostIdAndKind(
        change.userId(), change.gamePostId(), change.kind());
  }

  /**
   * Does nothing when the change was recorded before, so an event delivered twice counts once. A
   * player without a profile is skipped quietly: a profile is needed to join a game at all, so such
   * a player has no score to move and nothing to record.
   */
  @Transactional
  public void record(ReliabilityChange change) {
    if (isRecorded(change)) {
      return;
    }
    if (profileService.adjustReliability(change.userId(), change.kind().change())) {
      events.save(ReliabilityEvent.of(change));
    }
  }
}
