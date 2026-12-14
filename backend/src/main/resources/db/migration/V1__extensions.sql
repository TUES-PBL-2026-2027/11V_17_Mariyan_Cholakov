CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;  -- needed for the EXCLUDE constraint on tournament matches
CREATE EXTENSION IF NOT EXISTS citext;      -- case-insensitive email
