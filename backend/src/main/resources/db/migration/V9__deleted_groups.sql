-- A deleted group is only marked. Removing the row would set game_posts.group_id to null and turn
-- the group's private games into public ones.
ALTER TABLE groups ADD COLUMN deleted_at timestamptz;
