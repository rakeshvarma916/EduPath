"""Database access for local SQLite and hosted PostgreSQL."""
import os
import re
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "edupath.db"
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"
POSTGRES_SCHEMA_PATH = Path(__file__).resolve().parent / "schema_postgres.sql"


def _database_url():
    return (os.environ.get("DATABASE_URL") or "").strip()


def _postgres_query(query):
    """Translate the small set of SQLite statements used by EduPath."""
    query = re.sub(
        r"datetime\('now'\)",
        "(to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))",
        query, flags=re.IGNORECASE,
    )
    if re.match(r"\s*INSERT OR REPLACE INTO ai_roadmap_cache\b", query, re.IGNORECASE):
        query = re.sub(r"INSERT OR REPLACE INTO", "INSERT INTO", query, count=1, flags=re.IGNORECASE)
        query += " ON CONFLICT (goal_key, level) DO UPDATE SET payload = EXCLUDED.payload, created_at = EXCLUDED.created_at"
    query = re.sub(
        r"seconds\s*=\s*seconds\s*\+\s*excluded\.seconds",
        "seconds = study_log.seconds + EXCLUDED.seconds", query, flags=re.IGNORECASE,
    )
    return query.replace("?", "%s")


class _PostgresCursor:
    def __init__(self, cursor, lastrowid=None):
        self._cursor = cursor
        self.lastrowid = lastrowid

    def fetchone(self):
        return self._cursor.fetchone()

    def fetchall(self):
        return self._cursor.fetchall()


class _PostgresConnection:
    def __init__(self, url):
        import psycopg
        from psycopg.rows import dict_row

        self._connection = psycopg.connect(url, row_factory=dict_row)

    def execute(self, query, params=()):
        # The existing registration flow reads lastrowid after inserting a user.
        returns_id = bool(re.match(r"\s*INSERT INTO users\b", query, re.IGNORECASE))
        query = _postgres_query(query)
        if returns_id:
            query = query.rstrip().rstrip(";") + " RETURNING id"
        cursor = self._connection.execute(query, params or None)
        row = cursor.fetchone() if returns_id else None
        return _PostgresCursor(cursor, row["id"] if row else None)

    def commit(self):
        self._connection.commit()

    def rollback(self):
        self._connection.rollback()

    def close(self):
        self._connection.close()


def get_db():
    url = _database_url()
    if url:
        return _PostgresConnection(url)
    if os.environ.get("RENDER") or os.environ.get("RAILWAY_ENVIRONMENT"):
        raise RuntimeError("DATABASE_URL is required for the hosted database.")
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    url = _database_url()
    if url:
        import psycopg

        with psycopg.connect(url) as conn:
            conn.execute(POSTGRES_SCHEMA_PATH.read_text(encoding="utf-8"), prepare=False)
        return
    if os.environ.get("RENDER") or os.environ.get("RAILWAY_ENVIRONMENT"):
        raise RuntimeError("DATABASE_URL is required for the hosted database.")
    conn = get_db()
    try:
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        conn.commit()
    finally:
        conn.close()
