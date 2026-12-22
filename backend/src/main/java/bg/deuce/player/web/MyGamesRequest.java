package bg.deuce.player.web;

import bg.deuce.game.domain.MyGamesFilter;

/** The query string of the caller's game list. Everything is optional; a bad value is a 400. */
public record MyGamesRequest(String when, Integer page, Integer size) {

  MyGamesFilter toFilter() {
    return MyGamesFilter.of(when, page, size);
  }
}
