package bg.deuce.ranking.domain;

/** What a caller asked for: a scope by name, its key (which some scopes ignore) and a page. */
public record RankingQuery(String scope, String key, RankingPaging paging) {}
