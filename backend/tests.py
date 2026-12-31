"""Course test results.

  POST /api/test-results   a student saves one finished test (called by TestPage)

The admin routes in admin.py read the same table through test_summaries() and
test_attempts(), so an admin can see who has taken a test and how they did.
"""
import json
import re
from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify, request, session

from db import get_db

tests_bp = Blueprint("tests", __name__)

MAX_STORED_PER_STUDENT = 200


def _student_id():
    if session.get("role") == "student" and session.get("user_id"):
        return session["user_id"]
    return None


def _clean(text, limit):
    return re.sub(r"[\x00-\x1f]+", " ", str(text or "")).strip()[:limit]


def _int(value):
    # bool is an int subclass; reject it so `true` is not read as 1.
    if isinstance(value, bool) or not isinstance(value, int):
        return None
    return value


def _clean_steps(steps):
    out = []
    for item in (steps if isinstance(steps, list) else [])[:8]:
        if not isinstance(item, dict):
            continue
        correct, total = _int(item.get("correct")), _int(item.get("total"))
        title = _clean(item.get("title"), 80)
        if title and correct is not None and total is not None and 0 <= correct <= total <= 50:
            out.append({"title": title, "correct": correct, "total": total})
    return out


def _taken_at(value):
    """A client-supplied time is only used when it is a sensible past time. It
    lets tests taken before this feature existed keep their real dates."""
    now = datetime.now(timezone.utc)
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        if now - timedelta(days=365 * 2) <= parsed <= now + timedelta(minutes=5):
            return parsed.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except (TypeError, ValueError):
        pass
    return now.strftime("%Y-%m-%dT%H:%M:%SZ")


@tests_bp.post("/api/test-results")
def save_test_result():
    user_id = _student_id()
    if not user_id:
        return jsonify({"error": "Not signed in."}), 401

    data = request.get_json(silent=True) or {}
    title = _clean(data.get("courseTitle"), 120)
    correct, total = _int(data.get("correct")), _int(data.get("total"))

    if not title:
        return jsonify({"error": "A course title is required."}), 400
    if correct is None or total is None or not 1 <= total <= 50 or not 0 <= correct <= total:
        return jsonify({"error": "Invalid test score."}), 400

    percent = round(correct / total * 100)
    steps = _clean_steps(data.get("steps"))

    db = get_db()
    try:
        db.execute(
            """
            INSERT INTO test_results
                (user_id, course_title, course_number, correct, total, percent, steps_json, taken_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, title, _clean(data.get("courseNumber"), 8), correct, total,
             percent, json.dumps(steps), _taken_at(data.get("takenAt"))),
        )
        # Keep the table small: only the newest attempts per student are stored.
        db.execute(
            """
            DELETE FROM test_results WHERE user_id = ? AND id NOT IN (
                SELECT id FROM test_results WHERE user_id = ?
                ORDER BY taken_at DESC, id DESC LIMIT ?
            )
            """,
            (user_id, user_id, MAX_STORED_PER_STUDENT),
        )
        db.commit()
    finally:
        db.close()

    return jsonify({"ok": True})


@tests_bp.get("/api/test-results")
def list_test_results():
    user_id = _student_id()
    if not user_id:
        return jsonify({"error": "Not signed in."}), 401

    title = _clean(request.args.get("courseTitle"), 120).casefold()
    if not title:
        return jsonify({"attempts": []})

    db = get_db()
    try:
        attempts = test_attempts(db, user_id, limit=MAX_STORED_PER_STUDENT)
    finally:
        db.close()

    return jsonify({
        "attempts": [
            attempt for attempt in attempts
            if _clean(attempt["courseTitle"], 120).casefold() == title
        ]
    })


# ---- helpers used by admin.py ------------------------------------------------

def test_summaries(db, user_id=None):
    """{student_id: {taken, attempts, latestPercent, bestPercent, lastTakenAt, latestCourse}}"""
    where, args = ("WHERE user_id = ?", (user_id,)) if user_id else ("", ())
    rows = db.execute(
        f"""
        SELECT t.user_id,
               COUNT(*)          AS attempts,
               MAX(t.percent)    AS best,
               MAX(t.taken_at)   AS last_at,
               (SELECT percent FROM test_results x WHERE x.user_id = t.user_id
                ORDER BY x.taken_at DESC, x.id DESC LIMIT 1) AS latest,
               (SELECT course_title FROM test_results x WHERE x.user_id = t.user_id
                ORDER BY x.taken_at DESC, x.id DESC LIMIT 1) AS latest_course
        FROM test_results t
        {where}
        GROUP BY t.user_id
        """,
        args,
    ).fetchall()

    return {
        r["user_id"]: {
            "taken": True,
            "attempts": r["attempts"],
            "latestPercent": r["latest"],
            "bestPercent": r["best"],
            "lastTakenAt": r["last_at"],
            "latestCourse": r["latest_course"],
        }
        for r in rows
    }


def test_attempts(db, user_id, limit=50):
    rows = db.execute(
        """
        SELECT id, course_title, course_number, correct, total, percent, steps_json, taken_at
        FROM test_results WHERE user_id = ?
        ORDER BY taken_at DESC, id DESC LIMIT ?
        """,
        (user_id, limit),
    ).fetchall()

    attempts = []
    for r in rows:
        try:
            steps = json.loads(r["steps_json"] or "[]")
        except (TypeError, ValueError):
            steps = []
        attempts.append(
            {
                "id": r["id"],
                "courseTitle": r["course_title"],
                "courseNumber": r["course_number"] or "",
                "correct": r["correct"],
                "total": r["total"],
                "percent": r["percent"],
                "steps": steps,
                "takenAt": r["taken_at"],
            }
        )
    return attempts

