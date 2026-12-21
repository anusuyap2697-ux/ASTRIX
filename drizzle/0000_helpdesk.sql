CREATE TABLE cases (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, request_key TEXT NOT NULL,
 message TEXT NOT NULL, reference TEXT NOT NULL, category TEXT NOT NULL, priority TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Answered','Open','In review','Verified & resolved')),
 history TEXT NOT NULL CHECK(json_valid(history)), version INTEGER NOT NULL DEFAULT 1,
 created TEXT NOT NULL, updated TEXT NOT NULL,
 UNIQUE(owner,request_key)
);
--> statement-breakpoint
CREATE INDEX cases_by_owner ON cases(owner, updated DESC);
--> statement-breakpoint
CREATE INDEX cases_staff_queue ON cases(status, updated DESC);
