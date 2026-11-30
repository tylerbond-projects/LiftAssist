-- Accounts. Passwords are never stored: only a PBKDF2-SHA256 hash and its salt.
CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  username    TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pw_hash     TEXT NOT NULL,
  pw_salt     TEXT NOT NULL,
  pw_iter     INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);

-- Sign-in sessions. Only a SHA-256 hash of each token is stored, so a
-- leaked database can't be used to sign in as anyone.
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Each user's app data (profile, workouts, history, plan) as one JSON document.
-- rev goes up by one on every save so two devices can't silently overwrite each other.
CREATE TABLE user_data (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data        TEXT NOT NULL,
  rev         INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

-- Failed sign-ins and sign-ups, for rate limiting brute-force attempts.
CREATE TABLE auth_attempts (
  key         TEXT NOT NULL,
  ts          INTEGER NOT NULL
);
CREATE INDEX auth_attempts_key ON auth_attempts(key, ts);
