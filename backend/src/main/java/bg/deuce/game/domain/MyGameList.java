package bg.deuce.game.domain;

import java.util.List;

/** One page of a player's games; pages are counted from 0. */
public record MyGameList(List<MyGame> items, int page, int size, boolean hasNext) {}
