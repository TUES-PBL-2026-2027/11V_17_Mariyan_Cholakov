package bg.deuce.player.domain;

import java.util.List;

/** One page of the caller's games; pages are counted from 0. */
public record MyGamesPage(List<MyGameView> items, int page, int size, boolean hasNext) {}
