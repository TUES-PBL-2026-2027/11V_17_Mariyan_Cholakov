package bg.deuce.match.domain;

import java.util.Map;

/** Who is looking at matches, and the display names of the players they will see. */
public record MatchViewer(Long userId, Map<Long, String> playerNames) {

  public String nameOf(Long playerId) {
    return playerNames.get(playerId);
  }
}
