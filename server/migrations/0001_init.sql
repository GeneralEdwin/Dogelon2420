CREATE TABLE players (
  id TEXT PRIMARY KEY,            -- SHA-256 of a random key that only the player's browser knows
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,  -- lower-cased, so nobody can take a name twice
  best INTEGER NOT NULL DEFAULT 0,
  dist INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL
);
CREATE INDEX players_rank ON players (best DESC, dist DESC, at ASC);
CREATE TABLE runs (id TEXT PRIMARY KEY, started INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE INDEX runs_started ON runs (started);
