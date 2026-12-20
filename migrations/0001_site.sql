CREATE TABLE shipsite_events(id TEXT PRIMARY KEY,name TEXT NOT NULL,path TEXT NOT NULL,props TEXT NOT NULL,occurred_at TEXT NOT NULL,sid TEXT NOT NULL DEFAULT '');
CREATE INDEX events_time ON shipsite_events(occurred_at);
CREATE TABLE shipsite_contact_messages(id TEXT PRIMARY KEY,path TEXT NOT NULL,payload TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE rate_windows(bucket TEXT PRIMARY KEY,expires INTEGER NOT NULL,hits INTEGER NOT NULL);
CREATE INDEX rate_time ON rate_windows(expires);
