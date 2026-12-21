-- Players now join the leaderboards after 3 rated matches instead of 5, so the partial index has to
-- cover the same rows the leaderboard query reads.
DROP INDEX ratings_leaderboard_idx;
CREATE INDEX ratings_leaderboard_idx ON ratings (rating DESC) WHERE rated_matches >= 3;
