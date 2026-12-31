"""Where roadmap/progress actually gets saved on the server.

Previously this data only lived in the browser's localStorage, so there was
nothing for an admin to monitor. PUT /api/plan is the new call the frontend
makes whenever the roadmap changes (milestone completed, new course picked,
etc). POST /api/study-time logs today's studied seconds periodically.
"""
import json
from datetime import date

from flask import Blueprint, request, jsonify, session

from db import get_db

plan_bp = Blueprint("plan", __name__)


def _require_student():
    return session.get("role") == "student" and session.get("user_id")


@plan_bp.get("/api/plan")
def get_plan():
    if not _require_student():
        return jsonify({"error": "Not signed in."}), 401

    db = get_db()
    try:
        row = db.execute(
            "SELECT * FROM learning_plans WHERE user_id = ?",
            (session["user_id"],),
        ).fetchone()
    finally:
        db.close()

    if not row:
        return jsonify({"plan": None})

    plan = {
        "goal": row["goal"],
        "level": row["level"],
        "hoursPerWeek": row["hours_per_week"],
        "generatedGoal": row["generated_goal"],
        "courseId": row["course_id"],
        "selectedCourse": json.loads(row["selected_course_json"] or "null"),
        "roadmap": json.loads(row["roadmap_json"] or "[]"),
        "pastCourses": json.loads(row["past_courses_json"] or "[]"),
        "weeklySessionGoal": row["weekly_session_goal"],
    }
    return jsonify({"plan": plan})


def _is_empty_starter(data):
    if data.get("generatedGoal") or data.get("selectedCourse") or data.get("pastCourses"):
        return False
    if (data.get("courseId") or "starter") != "starter":
        return False
    try:
        return all(float(item.get("progress") or 0) == 0 for item in (data.get("roadmap") or []))
    except (TypeError, ValueError, AttributeError):
        return False


def _has_saved_learning(row):
    if not row:
        return False
    if row["generated_goal"] or (row["course_id"] or "starter") != "starter":
        return True
    try:
        selected = json.loads(row["selected_course_json"] or "null")
        past = json.loads(row["past_courses_json"] or "[]")
        roadmap = json.loads(row["roadmap_json"] or "[]")
        return bool(selected or past or any(float(item.get("progress") or 0) > 0 for item in roadmap))
    except (TypeError, ValueError, AttributeError):
        # Preserve an unfamiliar saved record rather than overwrite it.
        return True


@plan_bp.put("/api/plan")
def save_plan():
    if not _require_student():
        return jsonify({"error": "Not signed in."}), 401

    data = request.get_json(silent=True) or {}
    roadmap = data.get("roadmap") or []
    total = len(roadmap)
    completed = sum(1 for m in roadmap if float(m.get("progress") or 0) >= 100)
    progress = (
        round(sum(float(m.get("progress") or 0) for m in roadmap) / total)
        if total
        else 0
    )

    db = get_db()
    try:
        # Older browser builds may send the starter plan immediately after login.
        # Keep an existing learning plan when that happens.
        if _is_empty_starter(data):
            existing = db.execute(
                "SELECT * FROM learning_plans WHERE user_id = ?", (session["user_id"],)
            ).fetchone()
            if _has_saved_learning(existing):
                return jsonify({"ok": True, "preserved": True})

        db.execute(
            """
            INSERT INTO learning_plans (
                user_id, goal, level, hours_per_week, generated_goal, course_id,
                selected_course_json, roadmap_json, past_courses_json,
                weekly_session_goal, roadmap_progress, completed_milestones,
                total_milestones, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(user_id) DO UPDATE SET
                goal=excluded.goal,
                level=excluded.level,
                hours_per_week=excluded.hours_per_week,
                generated_goal=excluded.generated_goal,
                course_id=excluded.course_id,
                selected_course_json=excluded.selected_course_json,
                roadmap_json=excluded.roadmap_json,
                past_courses_json=excluded.past_courses_json,
                weekly_session_goal=excluded.weekly_session_goal,
                roadmap_progress=excluded.roadmap_progress,
                completed_milestones=excluded.completed_milestones,
                total_milestones=excluded.total_milestones,
                updated_at=datetime('now')
            """,
            (
                session["user_id"],
                data.get("goal") or "Web development",
                data.get("level") or "beginner",
                float(data.get("hoursPerWeek") or 4),
                data.get("generatedGoal") or "",
                data.get("courseId") or "starter",
                json.dumps(data.get("selectedCourse")),
                json.dumps(roadmap),
                json.dumps(data.get("pastCourses") or []),
                int(data.get("weeklySessionGoal") or 8),
                progress,
                completed,
                total,
            ),
        )
        db.commit()
    finally:
        db.close()

    return jsonify({"ok": True})


@plan_bp.post("/api/study-time")
def log_study_time():
    if not _require_student():
        return jsonify({"error": "Not signed in."}), 401

    data = request.get_json(silent=True) or {}
    seconds = max(0, int(data.get("seconds") or 0))
    log_date = data.get("date") or date.today().isoformat()

    if seconds <= 0:
        return jsonify({"ok": True})

    db = get_db()
    try:
        db.execute(
            """
            INSERT INTO study_log (user_id, log_date, seconds)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, log_date) DO UPDATE SET seconds = seconds + excluded.seconds
            """,
            (session["user_id"], log_date, seconds),
        )
        db.commit()
    finally:
        db.close()

    return jsonify({"ok": True})
