CREATE DATABASE IF NOT EXISTS ethiopian_calendar_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ethiopian_calendar_db;

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  eth_year INT UNSIGNED NOT NULL,
  eth_month TINYINT UNSIGNED NOT NULL,
  eth_day TINYINT UNSIGNED NOT NULL,
  gregorian_date DATE NOT NULL,
  event_time TIME NULL,
  reminder_offset_minutes SMALLINT UNSIGNED NULL,
  reminder_time TIME NULL,
  category ENUM('personal', 'work', 'holiday', 'birthday') NOT NULL DEFAULT 'personal',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_events_user_date (user_id, gregorian_date),
  KEY idx_events_ethiopian_date (eth_year, eth_month, eth_day),
  CONSTRAINT chk_events_eth_month CHECK (eth_month BETWEEN 1 AND 13),
  CONSTRAINT chk_events_eth_day CHECK (eth_day BETWEEN 1 AND 30),
  CONSTRAINT chk_events_reminder_offset CHECK (
    reminder_offset_minutes IS NULL OR reminder_offset_minutes IN (0, 15, 60, 1440)
  ),
  CONSTRAINT fk_events_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_holidays (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  name_am VARCHAR(150) NOT NULL,
  name_en VARCHAR(150) NOT NULL,
  eth_month TINYINT UNSIGNED NOT NULL,
  eth_day TINYINT UNSIGNED NOT NULL,
  is_public_holiday BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  KEY idx_custom_holidays_user_month_day (user_id, eth_month, eth_day),
  CONSTRAINT chk_custom_holidays_eth_month CHECK (eth_month BETWEEN 1 AND 13),
  CONSTRAINT chk_custom_holidays_eth_day CHECK (eth_day BETWEEN 1 AND 30),
  CONSTRAINT fk_custom_holidays_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (full_name, email, password_hash)
VALUES (
  'Abebe Kebede',
  'abebe@example.com',
  '$2a$10$0YXlTjb84UFaSM3opBaMnu/t61HFJ5ZhAytPAHQ92OqBHJDkWS4fa'
)
ON DUPLICATE KEY UPDATE
  password_hash = IF(
    password_hash = '$2a$10$HcrTBsutJsw3olYA7r6U9eh90ZDACjximTGFUoekvr8.N5UWkktcW',
    VALUES(password_hash),
    password_hash
  );

INSERT INTO events
  (user_id, title, description, eth_year, eth_month, eth_day, gregorian_date, category)
SELECT id, 'የገና በዓል', 'Ethiopian Christmas celebration', 2019, 4, 29, '2027-01-07', 'holiday'
FROM users WHERE email = 'abebe@example.com'
  AND NOT EXISTS (SELECT 1 FROM events WHERE title = 'የገና በዓል' AND eth_year = 2019 AND eth_month = 4 AND eth_day = 29);

INSERT INTO events
  (user_id, title, description, eth_year, eth_month, eth_day, gregorian_date, category)
SELECT id, 'የቤተሰብ ስብሰባ', 'Family gathering', 2019, 5, 11, '2027-01-19', 'personal'
FROM users WHERE email = 'abebe@example.com'
  AND NOT EXISTS (SELECT 1 FROM events WHERE title = 'የቤተሰብ ስብሰባ' AND eth_year = 2019 AND eth_month = 5 AND eth_day = 11);
