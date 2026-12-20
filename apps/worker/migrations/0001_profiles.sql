-- One row per signed-in (Google) player. Guests have no row: their name lives in their cookie.
CREATE TABLE profiles (
  player_id      TEXT PRIMARY KEY,             -- 'google:<sub>'
  name           TEXT NOT NULL,                -- the name shown at tables
  google_picture TEXT,                         -- the photo Google gave us at sign-in, if any
  avatar_mode    TEXT NOT NULL DEFAULT 'google'
                 CHECK (avatar_mode IN ('google', 'upload', 'generated')),
  avatar_type    TEXT,                         -- content type of the uploaded picture
  avatar_b64     TEXT,                         -- the uploaded picture, base64 (a few KB after the browser shrinks it)
  updated_at     INTEGER NOT NULL
);
