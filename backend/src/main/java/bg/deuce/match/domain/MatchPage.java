package bg.deuce.match.domain;

import java.util.List;

/** One page of a player's matches; pages are counted from 0. */
public record MatchPage(List<MatchDetails> items, int page, int size, boolean hasNext) {}
