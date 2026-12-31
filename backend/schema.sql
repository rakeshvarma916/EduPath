-- EduPath database schema.
-- One "users" table holds both students and admins, told apart by `role`.
-- Admin accounts are never created through the public /api/register route —
-- only through create_admin.py.

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    mobile        TEXT DEFAULT '',
    role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per student: their current roadmap/progress, synced from the
-- frontend (replaces what used to live only in the browser's localStorage).
CREATE TABLE IF NOT EXISTS learning_plans (
    user_id               INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    goal                  TEXT DEFAULT 'Web development',
    level                 TEXT DEFAULT 'beginner',
    hours_per_week        REAL DEFAULT 4,
    generated_goal        TEXT DEFAULT '',
    course_id             TEXT DEFAULT 'starter',
    selected_course_json  TEXT DEFAULT '',
    roadmap_json          TEXT NOT NULL DEFAULT '[]',
    past_courses_json     TEXT DEFAULT '[]',
    weekly_session_goal   INTEGER DEFAULT 8,
    roadmap_progress      INTEGER DEFAULT 0,
    completed_milestones  INTEGER DEFAULT 0,
    total_milestones      INTEGER DEFAULT 0,
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Daily study seconds per student, used for the activity heatmap and for
-- admin "last active" / "hours this week" stats.
CREATE TABLE IF NOT EXISTS study_log (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date  TEXT NOT NULL,   -- 'YYYY-MM-DD'
    seconds   INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_study_log_user_date ON study_log(user_id, log_date);

-- Cache of AI-written roadmaps so the same subject isn't generated twice.
CREATE TABLE IF NOT EXISTS ai_roadmap_cache (
    goal_key   TEXT NOT NULL,
    level      TEXT NOT NULL,
    payload    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (goal_key, level)
);

-- One row per completed course test, so admins can see who has taken a test
-- and how they scored. Written by POST /api/test-results (tests.py).
CREATE TABLE IF NOT EXISTS test_results (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_title  TEXT NOT NULL,
    course_number TEXT DEFAULT '',
    correct       INTEGER NOT NULL,
    total         INTEGER NOT NULL,
    percent       INTEGER NOT NULL,
    steps_json    TEXT NOT NULL DEFAULT '[]',   -- [{title, correct, total}] per roadmap step
    taken_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_test_results_user ON test_results(user_id, taken_at);