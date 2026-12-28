package bg.deuce.match.service;

import bg.deuce.common.DisputeSettledEvent;
import bg.deuce.common.MatchVoidedEvent;
import bg.deuce.common.ScoreDisputedEvent;
import bg.deuce.common.ScoreEnteredEvent;
import bg.deuce.match.domain.Match;
import java.util.List;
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

  void disputed(Match match, Long disputedById) {
    events.publishEvent(
        new ScoreDisputedEvent(match.getId(), disputedById, match.opponentIds(disputedById)));
  }

  /** A null answerer means nobody did and the proposal was accepted by the deadline passing. */
  void disputeAccepted(Match match, Long answeredById) {
    events.publishEvent(
        new DisputeSettledEvent(match.getId(), answeredById, playersBut(match, answeredById)));
  }

  /** Whoever caused it knows already. */
  void voided(Match match, Long causedById) {
    events.publishEvent(new MatchVoidedEvent(match.getId(), playersBut(match, causedById)));
  }

  private static List<Long> playersBut(Match match, Long userId) {
    return match.playerIds().stream().filter(id -> !id.equals(userId)).toList();
  }
}
