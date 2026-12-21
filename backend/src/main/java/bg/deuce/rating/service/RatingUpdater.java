package bg.deuce.rating.service;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import bg.deuce.common.MatchConfirmedEvent;
import bg.deuce.rating.domain.Glicko2Rating;
import bg.deuce.rating.domain.MarginOfVictory;
import bg.deuce.rating.domain.Rating;
import bg.deuce.rating.domain.RatingHistory;
import bg.deuce.rating.domain.RatingPair;
import bg.deuce.rating.domain.SinglesMatchRater;
import bg.deuce.rating.repository.RatingHistoryRepository;
import bg.deuce.rating.repository.RatingRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/** Moves both players' ratings when a singles match starts to count. */
@Component
public class RatingUpdater {

  private static final int PLAYERS_PER_MATCH = 2;

  private final RatingRepository ratings;
  private final RatingHistoryRepository history;
  private final SinglesMatchRater rater;
  private final Clock clock;

  public RatingUpdater(
      RatingRepository ratings,
      RatingHistoryRepository history,
      SinglesMatchRater rater,
      Clock clock) {
    this.ratings = ratings;
    this.history = history;
    this.rater = rater;
    this.clock = clock;
  }

  // After the commit there is no transaction left, so the writes need one of their own.
  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void onMatchConfirmed(MatchConfirmedEvent event) {
    // The history rows are the record that a match was rated: an event seen twice is rated once.
    if (!event.isSingles() || history.existsByMatchId(event.matchId())) {
      return;
    }
    rate(event);
  }

  private void rate(MatchConfirmedEvent event) {
    // A singles match has one player a side.
    Long winnerId = event.winners().getFirst();
    Long loserId = event.losers().getFirst();
    Map<Long, Rating> locked = lockBoth(event.matchId(), winnerId, loserId);
    Rating winner = locked.get(winnerId);
    Rating loser = locked.get(loserId);
    RatingPair after =
        rater.rate(
            new RatingPair(winner.toGlicko2(), loser.toGlicko2()),
            MarginOfVictory.scoresFor(event.winnerGames(), event.loserGames()));
    history.saveAll(
        List.of(
            apply(winner, after.winner(), event.matchId()),
            apply(loser, after.loser(), event.matchId())));
  }

  // A player needs a profile, and so a rating, to play at all: a missing row is a bug, not input.
  private Map<Long, Rating> lockBoth(Long matchId, Long winnerId, Long loserId) {
    Map<Long, Rating> locked =
        ratings.findAllForUpdate(List.of(winnerId, loserId)).stream()
            .collect(Collectors.toMap(Rating::getUserId, Function.identity()));
    if (locked.size() != PLAYERS_PER_MATCH) {
      throw new IllegalStateException("Match %d has a player without a rating".formatted(matchId));
    }
    return locked;
  }

  private RatingHistory apply(Rating rating, Glicko2Rating newValues, Long matchId) {
    BigDecimal before = rating.getRating();
    rating.apply(newValues, clock.instant());
    return RatingHistory.of(matchId, before, rating);
  }
}
