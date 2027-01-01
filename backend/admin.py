"""Admin routes. Completely separate login from students - an admin account
can only be created with create_admin.py, never through /api/register.
"""
import json
from datetime import date, timedelta

from flask import Blueprint, request, jsonify, session
from werkzeug.security import check_password_hash, generate_password_hash

from db import get_db
from insights import load_estimate, risk_for_student
from tests import test_summaries, test_attempts

admin_bp = Blueprint("admin", __name__)


def _saved_json(value, expected_type, fallback):
    try:
        parsed = json.loads(value) if value else fallback
    except (TypeError, ValueError):
        return fallback
    return parsed if isinstance(parsed, expected_type) else fallback


def _require_admin():
    return session.get("role") == "admin" and session.get("user_id")


def _admin_to_dict(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"]}


@admin_bp.post("/api/admin/login")
def admin_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    try:
        row = db.execute(
            "SELECT * FROM users WHERE email = ? AND role = 'admin'", (email,)
        ).fetchone()
    finally:
        db.close()

    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Incorrect admin email or password."}), 401

    session.clear()
    session["user_id"] = row["id"]
    session["role"] = "admin"
    session.permanent = True

    return jsonify({"admin": _admin_to_dict(row)})


@admin_bp.post("/api/admin/logout")
def admin_logout():
    session.clear()
    return jsonify({"ok": True})


@admin_bp.get("/api/admin/me")
def admin_me():
    if not _require_admin():
        return jsonify({"error": "Not signed in."}), 401

    db = get_db()
    try:
        row = db.execute(
            "SELECT * FROM users WHERE id = ?", (session["user_id"],)
        ).fetchone()
    finally:
        db.close()

    if not row:
        session.clear()
        return jsonify({"error": "Not signed in."}), 401

    return jsonify({"admin": _admin_to_dict(row)})


@admin_bp.post("/api/admin/change-password")
def admin_change_password():
    if not _require_admin():
        return jsonify({"error": "Please sign in again."}), 401

    data = request.get_json(silent=True) or {}
    current = data.get("currentPassword")
    new = data.get("newPassword")

    if not isinstance(current, str) or not isinstance(new, str) or not current or not new:
        return jsonify({"error": "Enter your current and new password."}), 400
    if len(new) < 8:
        return jsonify({"error": "New password must be at least 8 characters."}), 400
    if new == current:
        return jsonify(
            {"error": "Choose a password that is different from the current one."}
        ), 400

    db = get_db()
    try:
        row = db.execute(
            "SELECT id, password_hash FROM users WHERE id = ? AND role = 'admin'",
            (session["user_id"],),
        ).fetchone()

        if not row or not check_password_hash(row["password_hash"], current):
            return jsonify({"error": "Current password is incorrect."}), 403

        db.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (generate_password_hash(new), row["id"]),
        )
        db.commit()
    finally:
        db.close()

    return jsonify({"ok": True})


@admin_bp.get("/api/admin/students")
def list_students():
    if not _require_admin():
        return jsonify({"error": "Not signed in."}), 401

    db = get_db()
    try:
        rows = db.execute(
            """
            SELECT u.id, u.name, u.email, u.mobile, u.created_at,
                   p.goal, p.generated_goal, p.selected_course_json,
                   p.roadmap_progress, p.completed_milestones,
                   p.total_milestones, p.updated_at, p.hours_per_week
            FROM users u
            LEFT JOIN learning_plans p ON p.user_id = u.id
            WHERE u.role = 'student'
            ORDER BY u.created_at DESC
            """
        ).fetchall()

        week_ago = (date.today() - timedelta(days=7)).isoformat()
        summaries = test_summaries(db)
        students = []
        for row in rows:
            weekly_seconds = db.execute(
                "SELECT COALESCE(SUM(seconds), 0) AS s FROM study_log "
                "WHERE user_id = ? AND log_date >= ?",
                (row["id"], week_ago),
            ).fetchone()["s"]

            last_active = db.execute(
                "SELECT MAX(log_date) AS d FROM study_log WHERE user_id = ?",
                (row["id"],),
            ).fetchone()["d"]

            selected_course = _saved_json(row["selected_course_json"], dict, {})

            course_title = (
                row["generated_goal"]
                or (selected_course or {}).get("title")
                or row["goal"]
                or "Starter roadmap"
            )

            students.append(
                {
                    "id": row["id"],
                    "name": row["name"],
                    "email": row["email"],
                    "mobile": row["mobile"] or "",
                    "joinedAt": row["created_at"],
                    "currentCourse": course_title,
                    "roadmapProgress": row["roadmap_progress"] or 0,
                    "completedMilestones": row["completed_milestones"] or 0,
                    "totalMilestones": row["total_milestones"] or 0,
                    "weeklyStudySeconds": weekly_seconds,
                    "lastActive": last_active,
                    "updatedAt": row["updated_at"],
                    "tests": summaries.get(row["id"]) or {"taken": False, "attempts": 0},
                    "risk": risk_for_student(
                        row["roadmap_progress"],
                        last_active,
                        weekly_seconds,
                        row["hours_per_week"],
                        row["created_at"],
                        row["updated_at"],
                    ),
                }
            )
    finally:
        db.close()

    return jsonify({"students": students})


@admin_bp.get("/api/admin/students/<int:student_id>")
def student_detail(student_id):
    if not _require_admin():
        return jsonify({"error": "Not signed in."}), 401

    db = get_db()
    try:
        user_row = db.execute(
            "SELECT * FROM users WHERE id = ? AND role = 'student'",
            (student_id,),
        ).fetchone()
        if not user_row:
            return jsonify({"error": "Student not found."}), 404

        plan_row = db.execute(
            "SELECT * FROM learning_plans WHERE user_id = ?", (student_id,)
        ).fetchone()

        log_rows = db.execute(
            "SELECT log_date, seconds FROM study_log WHERE user_id = ? ORDER BY log_date",
            (student_id,),
        ).fetchall()
    finally:
        db.close()

    week_ago = (date.today() - timedelta(days=7)).isoformat()
    weekly_seconds = sum(r["seconds"] for r in log_rows if r["log_date"] >= week_ago)
    last_active = log_rows[-1]["log_date"] if log_rows else None
    progress = (plan_row["roadmap_progress"] or 0) if plan_row else 0
    risk = risk_for_student(
        progress,
        last_active,
        weekly_seconds,
        plan_row["hours_per_week"] if plan_row else 4,
        user_row["created_at"],
        plan_row["updated_at"] if plan_row else None,
    )
    db = get_db()
    try:
        estimate = load_estimate(db, student_id, progress)
        tests = {
            "summary": test_summaries(db, student_id).get(student_id)
            or {"taken": False, "attempts": 0},
            "attempts": test_attempts(db, student_id),
        }
    finally:
        db.close()

    roadmap = _saved_json(plan_row["roadmap_json"], list, []) if plan_row else []
    past_courses = _saved_json(plan_row["past_courses_json"], list, []) if plan_row else []
    roadmap = [item for item in roadmap if isinstance(item, dict)]
    past_courses = [item for item in past_courses if isinstance(item, dict)]
    activity = {r["log_date"]: r["seconds"] for r in log_rows}

    selected_course = _saved_json(plan_row["selected_course_json"], dict, None) if plan_row else None

    return jsonify(
        {
            "student": {
                "id": user_row["id"],
                "name": user_row["name"],
                "email": user_row["email"],
                "mobile": user_row["mobile"] or "",
                "joinedAt": user_row["created_at"],
            },
            "plan": {
                "goal": plan_row["goal"] if plan_row else None,
                "level": plan_row["level"] if plan_row else None,
                "generatedGoal": plan_row["generated_goal"] if plan_row else "",
                "selectedCourse": selected_course,
                "roadmapProgress": plan_row["roadmap_progress"] if plan_row else 0,
                "completedMilestones": (
                    plan_row["completed_milestones"] if plan_row else 0
                ),
                "totalMilestones": plan_row["total_milestones"] if plan_row else 0,
                "roadmap": roadmap,
                "pastCourses": past_courses,
            },
            "risk": risk,
            "estimate": estimate,
            "tests": tests,
            "dailyStudySeconds": activity,
        }
    )

def _summarize_course_insights(rows):
    groups = {}
    for row in rows:
        title = (row["course_title"] or "").strip()
        if not title:
            continue
        group = groups.setdefault(title.casefold(), {"title": title, "attempts": 0, "scores": {}})
        group["attempts"] += 1
        scores = group["scores"].setdefault(row["user_id"], [])
        if len(scores) < 2:
            scores.append(int(row["percent"]))

    courses, declines = [], []
    for group in groups.values():
        latest = [scores[0] for scores in group["scores"].values() if scores]
        courses.append({
            "title": group["title"],
            "students": len(latest),
            "attempts": group["attempts"],
            "average": round(sum(latest) / len(latest)) if latest else 0,
        })
        for student_id, scores in group["scores"].items():
            if len(scores) == 2 and scores[1] - scores[0] >= 10:
                declines.append({
                    "studentId": student_id,
                    "courseTitle": group["title"],
                    "latest": scores[0],
                    "previous": scores[1],
                    "drop": scores[1] - scores[0],
                })
    return {"courses": sorted(courses, key=lambda item: item["title"].casefold()), "declines": declines}


@admin_bp.get("/api/admin/course-insights")
def course_insights():
    if not _require_admin():
        return jsonify({"error": "Admin login required"}), 401
    db = get_db()
    try:
        rows = db.execute(
            "SELECT user_id, course_title, percent FROM test_results ORDER BY taken_at DESC, id DESC"
        ).fetchall()
    finally:
        db.close()
    return jsonify(_summarize_course_insights(rows))



from admin_analytics import build_admin_analytics


@admin_bp.get("/api/admin/analytics")
def admin_analytics():
    if not _require_admin():
        return jsonify({"error": "Not signed in."}), 401
    db = get_db()
    try:
        return jsonify(build_admin_analytics(db))
    finally:
        db.close()
