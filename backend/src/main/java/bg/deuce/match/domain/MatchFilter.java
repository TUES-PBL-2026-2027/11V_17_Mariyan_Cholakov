package bg.deuce.match.domain;

import bg.deuce.common.Paging;
import java.util.Arrays;
import java.util.List;

/** Which of a player's matches to list, with every default filled in. */
public record MatchFilter(MatchStatus status, int page, int size) {

  /** A null status means every status; a null page or size means the first page or the default. */
  public static MatchFilter of(MatchStatus status, Integer page, Integer size) {
    Paging paging = Paging.of(page, size);
    return new MatchFilter(status, paging.page(), paging.size());
  }

  public List<MatchStatus> statuses() {
    return status == null ? Arrays.asList(MatchStatus.values()) : List.of(status);
  }
}
