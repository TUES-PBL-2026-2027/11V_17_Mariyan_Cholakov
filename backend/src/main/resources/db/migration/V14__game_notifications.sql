ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
    CHECK (kind IN ('PLAYER_JOINED', 'SCORE_TO_CONFIRM', 'DISPUTE_SETTLED', 'RANK_CHANGED',
                    'GROUP_INVITE', 'MATCH_VOIDED', 'GAME_CANCELLED', 'PLAYER_LEFT'));

-- The list reads read rows too, which notifications_unread_idx does not cover.
CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC, id DESC);
