package bg.deuce.match.service;

import static bg.deuce.match.domain.MatchRules.FIRST_SIDE;
import static bg.deuce.match.domain.MatchRules.SECOND_SIDE;

import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.Score;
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
    Score score = match.score();
    return new MatchConfirmedEvent(
        match.getId(),
        match.getFormat().name(),
        match.side1(),
        match.side2(),
        match.getWinnerSide(),
        score.gamesWon(FIRST_SIDE),
        score.gamesWon(SECOND_SIDE),
        match.getConfirmedAt(),
        match.getGamePostId());
  }
}
