USE ethiopian_calendar_db;

UPDATE users
SET password_hash = '$2a$10$0YXlTjb84UFaSM3opBaMnu/t61HFJ5ZhAytPAHQ92OqBHJDkWS4fa'
WHERE email = 'abebe@example.com'
  AND password_hash = '$2a$10$HcrTBsutJsw3olYA7r6U9eh90ZDACjximTGFUoekvr8.N5UWkktcW';
