package bg.deuce.rating.domain;

import java.util.List;

/** Turns a player's rating and the games of one rating period into the new rating. */
public interface RatingEngine {

  /** An empty list is a period without games: only the deviation grows. */
  Glicko2Rating rate(Glicko2Rating player, List<GameOutcome> outcomes);
}
