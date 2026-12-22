package bg.deuce.game.domain;

import bg.deuce.common.Paging;

/** Which page of a player's games to list, with every default filled in. */
public record MyGamesFilter(MyGamesPeriod period, int page, int size) {

  /** A null period, page or size means the default. A bad one is refused. */
  public static MyGamesFilter of(String period, Integer page, Integer size) {
    Paging paging = Paging.of(page, size);
    return new MyGamesFilter(MyGamesPeriod.parse(period), paging.page(), paging.size());
  }
}
