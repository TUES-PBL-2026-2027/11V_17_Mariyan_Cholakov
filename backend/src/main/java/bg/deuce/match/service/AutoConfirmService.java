package bg.deuce.match.service;

import bg.deuce.match.domain.DueMatch;
import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.repository.MatchRepository;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

/**
 * Ends every wait whose deadline has passed, for a score or for a proposal against one. Not
 * transactional itself: each match gets its own transaction in {@link MatchAutoConfirmer}, and one
 * that fails is logged and passed over, so it holds back no other.
 */
@Service
public class AutoConfirmService {

  private static final Logger log = LoggerFactory.getLogger(AutoConfirmService.class);

  private final MatchRepository matches;
  private final MatchAutoConfirmer confirmer;

  public AutoConfirmService(MatchRepository matches, MatchAutoConfirmer confirmer) {
    this.matches = matches;
    this.confirmer = confirmer;
  }

  /** Returns how many matches were confirmed. */
  public int confirmDue(Instant now) {
    Pageable limit = PageRequest.ofSize(MatchRules.AUTO_CONFIRM_BATCH);
    int total = 0;
    // Each batch starts after the one before, so the run ends even when matches stay due.
    List<DueMatch> batch = matches.findDue(now, DueMatch.BEFORE_ALL, limit);
    while (!batch.isEmpty()) {
      total += confirmBatch(batch, now);
      batch = matches.findDue(now, batch.getLast(), limit);
    }
    if (total > 0) {
      log.info("Auto-confirmed {} matches", total);
    }
    return total;
  }

  private int confirmBatch(List<DueMatch> batch, Instant now) {
    var confirmed = 0;
    for (DueMatch due : batch) {
      if (confirm(due.id(), now)) {
        confirmed++;
      }
    }
    return confirmed;
  }

  // Caught and not thrown on: one bad match must not end the run for all the others. The next run
  // tries it again.
  private boolean confirm(Long matchId, Instant now) {
    try {
      return confirmer.confirm(matchId, now);
    } catch (RuntimeException e) {
      log.error("Could not auto-confirm match {}", matchId, e);
      return false;
    }
  }
}
