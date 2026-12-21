package bg.deuce.match.domain;

import java.util.Arrays;
import java.util.List;

/** Which of a player's matches to list, with every default filled in. */
public record MatchFilter(MatchStatus status, int page, int size) {

  /** A null status means every status; a null page or size means the first page or the default. */
  public static MatchFilter of(MatchStatus status, Integer page, Integer size) {
    return new MatchFilter(status, checkedPage(page), checkedSize(size));
  }

  public List<MatchStatus> statuses() {
    return status == null ? Arrays.asList(MatchStatus.values()) : List.of(status);
  }

  private static int checkedPage(Integer requested) {
    if (requested == null) {
      return 0;
    }
    if (requested < 0) {
      throw new InvalidMatchException("The page number cannot be negative");
    }
    return requested;
  }

  private static int checkedSize(Integer requested) {
    if (requested == null) {
      return MatchRules.DEFAULT_PAGE_SIZE;
    }
    if (requested < 1 || requested > MatchRules.MAX_PAGE_SIZE) {
      throw new InvalidMatchException(
          "The page size must be between 1 and " + MatchRules.MAX_PAGE_SIZE);
    }
    return requested;
  }
}
