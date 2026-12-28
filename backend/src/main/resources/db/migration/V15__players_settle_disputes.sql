-- Disputes are settled by the players: the side opposite the one who disputed accepts or rejects
-- the proposed score, and nobody else has a say.
--
-- The reason and resolution checks of disputes stay as they were, wider than what is written now:
-- rows from before keep their OTHER and KEPT_SCORE.

-- The job reads both kinds of wait.
DROP INDEX matches_awaiting_idx;
CREATE INDEX matches_due_idx ON matches (confirm_deadline)
    WHERE status IN ('AWAITING_CONFIRMATION', 'DISPUTED');

ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
    CHECK (kind IN ('PLAYER_JOINED', 'SCORE_TO_CONFIRM', 'SCORE_DISPUTED', 'DISPUTE_SETTLED',
                    'RANK_CHANGED', 'GROUP_INVITE', 'MATCH_VOIDED', 'GAME_CANCELLED',
                    'PLAYER_LEFT'));

-- Disputes still open were waiting for an admin. Those with nothing to accept are voided, as such a
-- dispute is from now on.
UPDATE matches SET status = 'VOIDED'
WHERE status = 'DISPUTED'
  AND id IN (SELECT match_id FROM disputes
             WHERE resolution IS NULL
               AND (proposed_sets IS NULL OR reason = 'DIDNT_PLAY'));

UPDATE disputes SET resolution = 'VOIDED', resolved_at = now()
WHERE resolution IS NULL
  AND (proposed_sets IS NULL OR reason = 'DIDNT_PLAY');

-- The rest get a whole window: their old deadline is past, so the job would accept them at once.
UPDATE matches SET confirm_deadline = now() + INTERVAL '48 hours'
WHERE status = 'DISPUTED';
