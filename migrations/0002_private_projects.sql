CREATE TABLE fm_sessions(token TEXT PRIMARY KEY, owner TEXT NOT NULL, profile TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX fm_expiry ON fm_sessions(expires);
CREATE TABLE fm_projects(id TEXT PRIMARY KEY, owner TEXT NOT NULL, saved INTEGER NOT NULL, data TEXT NOT NULL);
CREATE INDEX fm_library ON fm_projects(owner,saved);
