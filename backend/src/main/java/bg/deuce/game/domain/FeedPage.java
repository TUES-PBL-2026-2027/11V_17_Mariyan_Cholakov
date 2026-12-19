package bg.deuce.game.domain;

import java.util.List;

/** One page of the feed; pages are counted from 0. */
public record FeedPage(List<FeedItem> items, int page, int size, boolean hasNext) {}
