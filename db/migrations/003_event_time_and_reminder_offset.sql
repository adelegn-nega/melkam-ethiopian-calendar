USE ethiopian_calendar_db;

ALTER TABLE events
  ADD COLUMN event_time TIME NULL AFTER gregorian_date,
  ADD COLUMN reminder_offset_minutes SMALLINT UNSIGNED NULL AFTER event_time,
  ADD CONSTRAINT chk_events_reminder_offset CHECK (
    reminder_offset_minutes IS NULL OR reminder_offset_minutes IN (0, 15, 60, 1440)
  );
