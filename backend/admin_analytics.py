"""Aggregate admin learning analytics from saved student records."""
import json
from datetime import date, datetime, timedelta, timezone


def build_admin_analytics(db, today=None):
    today = today or datetime.now(timezone.utc).date()
    monday = today - timedelta(days=today.weekday())
    first_week = monday - timedelta(weeks=7)
    study = db.execute(
        """SELECT l.user_id, SUM(l.seconds) AS seconds
           FROM study_log l JOIN users u ON u.id = l.user_id
           WHERE u.role = 'student' AND l.log_date BETWEEN ? AND ?
           GROUP BY l.user_id HAVING SUM(l.seconds) > 0""",
        (monday.isoformat(), today.isoformat()),
    ).fetchall()
    plans = db.execute(
        """SELECT p.completed_milestones, p.total_milestones
           FROM learning_plans p JOIN users u ON u.id = p.user_id
           WHERE u.role = 'student' AND p.total_milestones > 0"""
    ).fetchall()
    tests = db.execute(
        """SELECT t.user_id, t.course_title, t.percent, t.steps_json, t.taken_at
           FROM test_results t JOIN users u ON u.id = t.user_id
           WHERE u.role = 'student'
           ORDER BY t.taken_at DESC, t.id DESC"""
    ).fetchall()

    latest = {}
    weeks = {first_week + timedelta(weeks=i): [] for i in range(8)}
    topics = {}
    for test in tests:
        try:
            percent = float(test["percent"])
            taken = date.fromisoformat(str(test["taken_at"])[:10])
        except (ValueError, TypeError):
            continue
        if not 0 <= percent <= 100 or taken > today:
            continue
        latest.setdefault(test["user_id"], percent)
        if taken < first_week:
            continue
        week = taken - timedelta(days=taken.weekday())
        if week in weeks:
            weeks[week].append(percent)
        try:
            steps = json.loads(test["steps_json"] or "[]")
        except (ValueError, TypeError):
            continue
        if not isinstance(steps, list):
            continue
        for step in steps:
            if not isinstance(step, dict):
                continue
            title = str(step.get("title") or "").strip()
            course = str(test["course_title"] or "").strip()
            try:
                correct, total = int(step["correct"]), int(step["total"])
            except (KeyError, ValueError, TypeError, OverflowError):
                continue
            if not title or total <= 0 or not 0 <= correct <= total:
                continue
            key = (course.casefold(), title.casefold())
            topic = topics.setdefault(key, {"course": course, "title": title, "correct": 0, "total": 0})
            topic["correct"] += correct
            topic["total"] += total

    difficult = [
        {**topic, "percent": round(100 * topic["correct"] / topic["total"])}
        for topic in topics.values()
    ]
    difficult.sort(key=lambda topic: (topic["correct"] / topic["total"], -topic["total"]))
    completed = sum(1 for plan in plans if (plan["completed_milestones"] or 0) >= plan["total_milestones"])
    return {
        "weekStart": monday.isoformat(),
        "activeStudents": len(study),
        "averageStudyHours": round(sum(row["seconds"] for row in study) / len(study) / 3600, 2) if study else None,
        "completionRate": round(100 * completed / len(plans)) if plans else None,
        "completedPlans": completed,
        "eligiblePlans": len(plans),
        "averageTestScore": round(sum(latest.values()) / len(latest)) if latest else None,
        "testStudents": len(latest),
        "weeklyPerformance": [
            {"weekStart": week.isoformat(), "average": round(sum(scores) / len(scores)) if scores else None,
             "attempts": len(scores)}
            for week, scores in weeks.items()
        ],
        "difficultTopics": [topic for topic in difficult if topic["percent"] < 75][:8],
    }
