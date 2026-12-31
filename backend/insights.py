"""Small, explainable "ML" helpers - no heavy dependencies.

* recommend():           TF-IDF + cosine similarity (content-based recommender)
* risk_for_student():    transparent rule-based drop-off flag for the admin
* estimate_completion(): pace-based finish-date estimate
"""
import math
import re
from collections import Counter
from datetime import date, datetime, timedelta

from catalog import CATALOG, PREREQUISITES

_STOP = {
    "the", "and", "for", "with", "your", "you", "to", "of", "in", "on", "a", "an",
    "is", "are", "how", "what", "this", "that", "from", "into", "use", "using",
    "learn", "build", "step", "work", "working", "basics", "basic", "small",
}


def tokenize(text):
    tokens = []
    for word in re.findall(r"[a-z]+", (text or "").lower()):
        if word in _STOP or len(word) < 2:
            continue
        if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        tokens.append(word)
    return tokens


def _norm(title):
    return re.sub(r"[^a-z0-9]+", " ", (title or "").lower()).strip()


def _cosine(a, b):
    dot = sum(a[t] * b.get(t, 0) for t in a)
    na = math.sqrt(sum(v * v for v in a.values()))
    nb = math.sqrt(sum(v * v for v in b.values()))
    return dot / (na * nb) if na and nb else 0.0


def recommend(goal_texts, completed_titles, past_courses, current_title="",
              current_progress=0, limit=3):
    """goal_texts: list of (text, weight). completed_titles: milestone titles done.
    past_courses: [{'title', 'progress'}]. Returns top `limit` catalogue entries."""
    docs = []
    for skill in CATALOG:
        text = " ".join([skill["title"]] * 3 + [skill["description"], skill["keywords"]])
        docs.append(Counter(tokenize(text)))

    n = len(docs)
    df = Counter(t for d in docs for t in d)
    idf = {t: math.log((n + 1) / (c + 1)) + 1 for t, c in df.items()}
    doc_vecs = [{t: f * idf[t] for t, f in d.items()} for d in docs]

    profile = Counter()
    for text, weight in goal_texts:
        for t in tokenize(text):
            profile[t] += weight
    for title in completed_titles:
        for t in tokenize(title):
            profile[t] += 2
    for course in past_courses:
        for t in tokenize(course.get("title", "")):
            profile[t] += 2
    profile_vec = {t: f * idf[t] for t, f in profile.items() if t in idf}

    # Which catalogue skills are already finished or currently running?
    finished, running = set(), _norm(current_title)
    for skill in CATALOG:
        key = _norm(skill["title"])
        if key == running and float(current_progress or 0) >= 100:
            finished.add(skill["number"])
        for course in past_courses:
            if _norm(course.get("title")) == key and float(course.get("progress") or 0) >= 100:
                finished.add(skill["number"])

    results = []
    for skill, vec in zip(CATALOG, doc_vecs):
        key = _norm(skill["title"])
        if key == running or skill["number"] in finished:
            continue

        score = _cosine(profile_vec, vec)
        reason = ""

        prereqs = PREREQUISITES.get(skill["number"], [])
        done_prereq = next((p for p in prereqs if p in finished), None)
        if done_prereq:
            score += 0.15
            prereq_title = next(s["title"] for s in CATALOG if s["number"] == done_prereq)
            reason = f"Builds on {prereq_title}, which you finished"
        elif prereqs and profile_vec:
            score -= 0.05  # a little lower if the foundation isn't done yet

        if not reason:
            shared = sorted(
                (t for t in profile_vec if t in vec),
                key=lambda t: profile_vec[t] * vec[t],
                reverse=True,
            )[:2]
            if shared and score > 0.05:
                reason = "Matches your interest in " + " and ".join(shared)

        results.append({"number": skill["number"], "title": skill["title"],
                        "score": round(max(score, 0), 3), "reason": reason})

    if not profile_vec:
        for r in results:
            r["reason"] = "A good place to start"
        return results[:limit]

    results.sort(key=lambda r: (-r["score"], r["number"]))
    for r in results:
        r["reason"] = r["reason"] or "A good next step to broaden your skills"
    return results[:limit]


def _to_date(value):
    try:
        return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


def risk_for_student(progress, last_active, weekly_seconds, target_hours,
                     joined_at, updated_at, today=None):
    """Explainable drop-off flag. Returns {'level', 'reasons'}.
    level: done | new | low | medium | high"""
    today = today or date.today()
    if float(progress or 0) >= 100:
        return {"level": "done", "reasons": ["Roadmap complete"]}

    joined = _to_date(joined_at)
    last = _to_date(last_active)
    updated = _to_date(updated_at)
    days_since_join = (today - joined).days if joined else 0

    points, reasons = 0, []

    if last is None:
        if days_since_join <= 7:
            return {"level": "new", "reasons": ["Joined this week"]}
        points += 3
        reasons.append(f"No study time logged since joining {days_since_join} days ago")
    else:
        idle = (today - last).days
        if idle >= 14:
            points += 3
            reasons.append(f"No study for {idle} days")
        elif idle >= 7:
            points += 2
            reasons.append(f"No study for {idle} days")
        elif idle >= 4:
            points += 1
            reasons.append(f"No study for {idle} days")

        target = float(target_hours or 4) * 3600
        if target > 0 and weekly_seconds < 0.25 * target and idle >= 4:
            points += 1
            reasons.append("Studied under 25% of the weekly target")

    if updated and (today - updated).days >= 14 and float(progress or 0) < 100:
        points += 1
        reasons.append("Roadmap not updated in 2+ weeks")

    level = "high" if points >= 3 else "medium" if points >= 2 else "low"
    return {"level": level, "reasons": reasons or ["On track"]}


def estimate_completion(progress, total_seconds, recent_seconds_14d, today=None):
    """Rough finish date from how long progress has taken so far and the
    student's pace over the last two weeks."""
    today = today or date.today()
    progress = float(progress or 0)
    if progress >= 100:
        return {"status": "done"}
    if progress < 10 or total_seconds < 1800:
        return {"status": "not_enough_data"}

    weekly = recent_seconds_14d / 2
    if weekly < 900:
        return {"status": "low_pace"}

    remaining = (100 - progress) * (total_seconds / progress)
    weeks = remaining / weekly
    if weeks > 104:
        return {"status": "too_far"}

    finish = today + timedelta(days=round(weeks * 7))
    return {"status": "ok", "weeksRemaining": round(weeks, 1),
            "finishDate": finish.isoformat()}


def load_estimate(db, user_id, progress, today=None):
    """Reads study_log and returns estimate_completion() for one student."""
    today = today or date.today()
    total = db.execute(
        "SELECT COALESCE(SUM(seconds), 0) AS s FROM study_log WHERE user_id = ?",
        (user_id,),
    ).fetchone()["s"]
    recent = db.execute(
        "SELECT COALESCE(SUM(seconds), 0) AS s FROM study_log "
        "WHERE user_id = ? AND log_date >= ?",
        (user_id, (today - timedelta(days=13)).isoformat()),
    ).fetchone()["s"]
    return estimate_completion(progress, total, recent, today)