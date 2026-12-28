-- Players no longer report each other for not turning up. Whoever can't come cancels, and the rest
-- is trust. Only the system records changes now, so nobody is named as having reported one.
DELETE FROM reliability_events WHERE kind = 'NO_SHOW';

ALTER TABLE reliability_events DROP COLUMN reported_by;

ALTER TABLE reliability_events DROP CONSTRAINT reliability_events_kind_check;
ALTER TABLE reliability_events ADD CONSTRAINT reliability_events_kind_check
    CHECK (kind IN ('PLAYED', 'LATE_CANCEL'));
