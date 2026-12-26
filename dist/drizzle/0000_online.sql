CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, updated INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS players (room TEXT NOT NULL, token TEXT PRIMARY KEY, slot INTEGER NOT NULL, nick TEXT NOT NULL, pose TEXT, last_seen INTEGER NOT NULL, UNIQUE(room,slot));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS players_room_seen ON players(room,last_seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS profiles (nick TEXT PRIMARY KEY, settings TEXT NOT NULL, updated INTEGER NOT NULL);
