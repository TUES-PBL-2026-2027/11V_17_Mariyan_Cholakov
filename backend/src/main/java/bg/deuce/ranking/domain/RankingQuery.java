package bg.deuce.ranking.domain;

import bg.deuce.common.Paging;

/** What a caller asked for: a scope by name, its key (which some scopes ignore) and a page. */
public record RankingQuery(String scope, String key, Paging paging) {}
