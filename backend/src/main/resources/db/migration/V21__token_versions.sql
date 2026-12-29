-- A token carries the number its account had when it was issued. Raising the number on the account
-- refuses every token issued before, which otherwise stays good until it expires.
ALTER TABLE users ADD COLUMN token_version integer NOT NULL DEFAULT 0;
