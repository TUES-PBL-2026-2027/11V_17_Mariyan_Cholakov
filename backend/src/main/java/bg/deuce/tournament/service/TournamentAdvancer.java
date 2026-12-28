package bg.deuce.tournament.service;

import bg.deuce.common.TournamentMatchReadyEvent;
import bg.deuce.tournament.domain.DecidedMatches;
import bg.deuce.tournament.domain.Tournament;
import bg.deuce.tournament.domain.TournamentMatch;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/** Moves a tournament on after one of its matches got a winner. */
@Component
public class TournamentAdvancer {

  private final DrawReader reader;
  private final TournamentFormats formats;
  private final ApplicationEventPublisher events;

  public TournamentAdvancer(
      DrawReader reader, TournamentFormats formats, ApplicationEventPublisher events) {
    this.reader = reader;
    this.formats = formats;
    this.events = events;
  }

  /** The caller holds the tournament's lock; {@code draw} is all of its matches. */
  void advance(Tournament tournament, List<TournamentMatch> draw, TournamentMatch decided) {
    draw.stream()
        .filter(match -> match.getId().equals(decided.getNextMatchId()))
        .findFirst()
        .ifPresent(next -> sendOn(decided, next));
    if (draw.stream().allMatch(TournamentMatch::isDecided)) {
      DecidedMatches played = reader.read(tournament.getId(), draw, reader.scoresOf(draw));
      tournament.finish(formats.of(tournament.getFormat()).champion(played));
    }
  }

  private void sendOn(TournamentMatch decided, TournamentMatch next) {
    next.receive(decided.getWinnerId(), decided.at());
    if (next.hasBothPlayers()) {
      events.publishEvent(
          new TournamentMatchReadyEvent(
              next.getTournamentId(), next.getPlayer1Id(), next.getPlayer2Id()));
    }
  }
}
