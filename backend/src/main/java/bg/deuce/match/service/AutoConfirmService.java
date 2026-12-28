package bg.deuce.match.service;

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
 * transactional itself: each match gets its own transaction in {@link MatchAutoConfirmer}, so one
 * failing match leaves the others alone.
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
    while (true) {
      int confirmed = confirmBatch(matches.findDueIds(now, limit), now);
      total += confirmed;
      // A batch that confirmed nothing would be read again as it is, so stop instead of looping.
      if (confirmed == 0) {
        break;
      }
    }
    if (total > 0) {
      log.info("Auto-confirmed {} matches", total);
    }
    return total;
  }

  // No catch: confirming a due match under its lock cannot break a rule, so an exception here is
  // the database failing. That ends the run; the next run picks up whatever is still due.
  private int confirmBatch(List<Long> ids, Instant now) {
    var confirmed = 0;
    for (Long id : ids) {
      if (confirmer.confirm(id, now)) {
        confirmed++;
      }
    }
    return confirmed;
  }
}
