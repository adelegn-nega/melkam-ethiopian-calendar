USE ethiopian_calendar_db;

ALTER TABLE custom_holidays
  ADD COLUMN user_id INT UNSIGNED NULL AFTER id;

UPDATE custom_holidays AS holiday
JOIN users AS account ON account.email = 'abebe@example.com'
SET holiday.user_id = account.id
WHERE holiday.user_id IS NULL;

ALTER TABLE custom_holidays
  MODIFY user_id INT UNSIGNED NOT NULL,
  ADD KEY idx_custom_holidays_user_month_day (user_id, eth_month, eth_day),
  ADD CONSTRAINT fk_custom_holidays_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE;
