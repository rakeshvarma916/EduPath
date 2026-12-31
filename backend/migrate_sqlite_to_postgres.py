"""Copy an existing EduPath SQLite database into an empty PostgreSQL database.

Run without --apply to inspect source table counts. No data is sent in dry runs.
"""
import argparse
import os
import sqlite3
from pathlib import Path

TABLES = ("users", "learning_plans", "study_log", "ai_roadmap_cache", "test_results")
IDENTITY_TABLES = ("users", "study_log", "test_results")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sqlite", default=str(Path(__file__).with_name("edupath.db")))
    parser.add_argument("--apply", action="store_true", help="Copy records to the configured PostgreSQL database")
    args = parser.parse_args()
    source_path = Path(args.sqlite).resolve()
    if not source_path.is_file():
        raise SystemExit("SQLite source file does not exist.")
    source = sqlite3.connect(source_path.as_uri() + "?mode=ro", uri=True)
    source.row_factory = sqlite3.Row
    try:
        records = {}
        for table in TABLES:
            cursor = source.execute(f"SELECT * FROM {table}")
            columns = [column[0] for column in cursor.description]
            records[table] = (columns, [tuple(row) for row in cursor.fetchall()])
            print(f"{table}: {len(records[table][1])} rows")
    finally:
        source.close()
    if not args.apply:
        print("Dry run only. No records were sent.")
        return
    url = (os.environ.get("DATABASE_URL") or "").strip()
    if not url:
        raise SystemExit("Set DATABASE_URL for the destination before using --apply.")
    import psycopg
    from psycopg import sql
    from db import init_db

    init_db()
    with psycopg.connect(url) as destination:
        destination.execute(
            sql.SQL("LOCK TABLE {} IN EXCLUSIVE MODE").format(
                sql.SQL(", ").join(sql.Identifier(table) for table in TABLES)
            )
        )
        for table in TABLES:
            count = destination.execute(
                sql.SQL("SELECT COUNT(*) FROM {}").format(sql.Identifier(table))
            ).fetchone()[0]
            if count:
                raise SystemExit(f"Destination table {table} is not empty. Nothing was copied.")
        for table in TABLES:
            columns, rows = records[table]
            if not rows:
                continue
            statement = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
                sql.Identifier(table),
                sql.SQL(", ").join(map(sql.Identifier, columns)),
                sql.SQL(", ").join(sql.Placeholder() for _ in columns),
            )
            with destination.cursor() as cursor:
                cursor.executemany(statement, rows)
        for table in IDENTITY_TABLES:
            destination.execute(
                sql.SQL("SELECT setval(pg_get_serial_sequence(%s, 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM {}")
                .format(sql.Identifier(table)),
                (table,),
            )
    print("Copy completed. The SQLite source was left unchanged.")


if __name__ == "__main__":
    main()
