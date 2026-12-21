package bg.deuce.ranking.domain;

/** Which page of a leaderboard to read, with every default filled in. */
public record RankingPaging(int page, int size) {

  /** A null page means the first page and a null size means the default. */
  public static RankingPaging of(Integer page, Integer size) {
    return new RankingPaging(checkedPage(page), checkedSize(size));
  }

  /** A long, so a huge page number cannot wrap around. */
  public long offset() {
    return (long) page * size;
  }

  private static int checkedPage(Integer requested) {
    if (requested == null) {
      return 0;
    }
    if (requested < 0) {
      throw new InvalidRankingPageException("The page number cannot be negative");
    }
    return requested;
  }

  private static int checkedSize(Integer requested) {
    if (requested == null) {
      return RankingRules.DEFAULT_PAGE_SIZE;
    }
    if (requested < RankingRules.MIN_PAGE_SIZE || requested > RankingRules.MAX_PAGE_SIZE) {
      throw new InvalidRankingPageException(
          "The page size must be between "
              + RankingRules.MIN_PAGE_SIZE
              + " and "
              + RankingRules.MAX_PAGE_SIZE);
    }
    return requested;
  }
}
