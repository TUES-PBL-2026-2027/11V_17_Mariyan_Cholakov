package bg.deuce.match.service;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreEnteredEvent;
import bg.deuce.match.domain.DisputeResolution;
import bg.deuce.match.domain.Match;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/**
 * Tells the rest of the app what happened to a match besides it starting to count (that is {@link
 * MatchConfirmedPublisher}). The recipients are worked out here, from the match, so listeners never
 * call back into the match feature.
 */
@Component
public class MatchEventPublisher {

  private final ApplicationEventPublisher events;

  public MatchEventPublisher(ApplicationEventPublisher events) {
    this.events = events;
  }

  /** The match must be saved already, so it has an id. */
  void scoreEntered(Match match) {
    events.publishEvent(
        new ScoreEnteredEvent(match.getId(), match.getEnteredBy(), match.answeringPlayerIds()));
  }

  void voided(Match match) {
    events.publishEvent(new MatchVoidedEvent(match.getId(), match.playerIds()));
  }

  /** An admin's outcome either left the match counting or voided it; the match knows which. */
  void disputeResolved(Match match, DisputeResolution outcome, Long adminId) {
    if (match.isConfirmed()) {
      events.publishEvent(
          new DisputeSettledEvent(match.getId(), adminId, match.playerIds(), outcome.name()));
      return;
    }
    voided(match);
  }
}
