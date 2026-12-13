-- Zaker database schema (D1 / Turso, SQLite dialect)
-- exam_items + item_streams: question bank (ministry books + past exams)
-- the rest: Zaker app tables (users, progress, mistakes, exams...)

CREATE TABLE IF NOT EXISTS exam_items (id TEXT PRIMARY KEY, kind TEXT NOT NULL, year INTEGER, section TEXT NOT NULL DEFAULT 'مشترك', subject TEXT NOT NULL, lesson TEXT, unit TEXT, exam_type TEXT, session TEXT, source_kind TEXT, source_label TEXT, source_url TEXT, page INTEGER, q_type TEXT, ord INTEGER, image TEXT, body TEXT, choices TEXT, answer TEXT, answer_status TEXT DEFAULT 'unconfirmed', ai_answer TEXT, ai_answer_text TEXT, ai_explanation TEXT, ai_confidence TEXT, ai_label TEXT,
  book_answer TEXT,
  note TEXT, needs_visual INTEGER DEFAULT 0, math_review INTEGER DEFAULT 0, needs_review INTEGER DEFAULT 0, batch_id TEXT, hidden INTEGER NOT NULL DEFAULT 2, imported_at INTEGER);
CREATE TABLE IF NOT EXISTS item_streams (item_id TEXT NOT NULL, stream TEXT NOT NULL, batch_id TEXT, hidden INTEGER NOT NULL DEFAULT 2, PRIMARY KEY (item_id, stream));
CREATE INDEX IF NOT EXISTS idx_items_kind_subject ON exam_items(kind, hidden, subject, ord);
CREATE INDEX IF NOT EXISTS idx_item_streams_stream ON item_streams(stream, item_id);


CREATE TABLE users (
  id TEXT PRIMARY KEY,              -- uuid
  google_sub TEXT UNIQUE,           -- google account id
  name TEXT,
  email TEXT,
  avatar TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE guest_merges (
  guest_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  merged_at INTEGER NOT NULL
);

CREATE TABLE progress (   -- one row per user+lesson
  user_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  lesson TEXT NOT NULL,
  answered INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  pct INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, subject, lesson)
);

CREATE TABLE answers (    -- raw answer log (for repeats/traps)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  qid TEXT NOT NULL,
  ok INTEGER NOT NULL,
  ts INTEGER NOT NULL
);

CREATE TABLE mistakes (
  user_id TEXT NOT NULL,
  qid TEXT NOT NULL,
  tries_wrong INTEGER NOT NULL DEFAULT 1,
  fixed INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  last_ts INTEGER NOT NULL,
  PRIMARY KEY (user_id, qid)
);

CREATE TABLE streak_days (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,                  -- YYYY-MM-DD (Africa/Cairo)
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  subject TEXT,
  total INTEGER, correct INTEGER, seconds INTEGER,
  ts INTEGER NOT NULL
);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,              -- e.g. phy-2025-s1-q12
  subject TEXT NOT NULL,
  lesson TEXT,
  year INTEGER,
  session INTEGER,
  body TEXT NOT NULL,               -- question text (may include html for math)
  a TEXT, b TEXT, c TEXT, d TEXT,   -- choices
  answer TEXT NOT NULL,             -- 'a'..'d'
  source_page TEXT                  -- provenance: file/page in thanaweya_exams
, explanation TEXT, figs TEXT, ord INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, src TEXT DEFAULT 'verified');

CREATE TABLE ask_usage (key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (key, day));

CREATE TABLE creds (user_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, created_at INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS qstate (   -- one row per user+question: the account's own progress
  user_id TEXT NOT NULL,
  qid TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  node TEXT NOT NULL DEFAULT '',      -- lesson key the question sits under (b:..., g*)
  title TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,       -- attempts
  ok INTEGER NOT NULL DEFAULT 0,      -- last result
  at INTEGER NOT NULL DEFAULT 0,      -- last attempt, unix seconds (merge key)
  PRIMARY KEY (user_id, qid)
);

CREATE TABLE IF NOT EXISTS pflags (   -- per-user progress flags (a wipe from another device)
  user_id TEXT PRIMARY KEY,
  reset_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE auth_rl (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, win));

CREATE TABLE questions_x(
  id TEXT,
  subject TEXT,
  lesson TEXT,
  year INT,
  session INT,
  body TEXT,
  a TEXT,
  b TEXT,
  c TEXT,
  d TEXT,
  answer TEXT,
  source_page TEXT,
  explanation TEXT,
  figs TEXT,
  ord INT,
  hidden INT,
  src TEXT
);

CREATE INDEX idx_answers_user ON answers(user_id, ts);

CREATE INDEX idx_questions_subject ON questions(subject, lesson);

CREATE VIEW questions_all AS SELECT * FROM questions UNION ALL SELECT * FROM questions_x;

-- chat + زيكا (14 Dec 2026): student to student chat, groups, files, assistant
CREATE TABLE IF NOT EXISTS chat_threads (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT, dm_key TEXT, created_by TEXT, created_at INTEGER, last_at INTEGER DEFAULT 0, last_text TEXT DEFAULT '', last_user TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS chat_members (thread_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT DEFAULT 'member', joined_at INTEGER, last_read INTEGER DEFAULT 0, PRIMARY KEY (thread_id, user_id));
CREATE TABLE IF NOT EXISTS chat_msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT, kind TEXT DEFAULT 'text', file_id TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS chat_files (id TEXT PRIMARY KEY, thread_id TEXT, user_id TEXT, name TEXT, mime TEXT, size INTEGER, data BLOB, created_at INTEGER);
CREATE TABLE IF NOT EXISTS chat_blocks (user_id TEXT NOT NULL, blocked TEXT NOT NULL, at INTEGER, PRIMARY KEY (user_id, blocked));
CREATE TABLE IF NOT EXISTS chat_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT, msg_id INTEGER, reporter TEXT, target TEXT, reason TEXT, snapshot TEXT, created_at INTEGER, state TEXT DEFAULT 'open');
CREATE TABLE IF NOT EXISTS chat_codes (user_id TEXT PRIMARY KEY, code TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS chat_rl (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, win));
CREATE INDEX IF NOT EXISTS idx_chat_msgs_thread ON chat_msgs(thread_id, id);
CREATE INDEX IF NOT EXISTS idx_chat_members_user ON chat_members(user_id);
