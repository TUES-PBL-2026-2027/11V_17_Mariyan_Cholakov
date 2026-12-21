package bg.deuce.match.service;

import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.domain.Match;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/**
 * Tells the rest of the app that a match counts. Every way a match starts to count goes through
 * here, so the event is always the same.
 */
@Component
public class MatchConfirmedPublisher {

  private final ApplicationEventPublisher events;

  public MatchConfirmedPublisher(ApplicationEventPublisher events) {
    this.events = events;
  }

  /** The match must be confirmed or resolved already. */
  void publish(Match match) {
    events.publishEvent(eventOf(match));
  }

  static MatchConfirmedEvent eventOf(Match match) {
    return new MatchConfirmedEvent(
        match.getId(),
        match.getFormat().name(),
        match.side1(),
        match.side2(),
        match.getWinnerSide(),
        match.getConfirmedAt());
  }
}
