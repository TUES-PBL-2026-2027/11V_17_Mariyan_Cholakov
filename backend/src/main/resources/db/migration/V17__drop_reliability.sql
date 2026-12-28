-- Deuce runs on trust: leaving or cancelling a game costs nothing, however late, so there is no
-- score to keep and no record of what moved it.
DROP TABLE reliability_events;

ALTER TABLE player_profiles DROP COLUMN reliability;
