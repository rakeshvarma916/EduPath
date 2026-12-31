"""Student-facing auth routes. Matches the API shape App.jsx already calls:
POST /api/register, POST /api/login, GET /api/me, PUT /api/profile.
Session cookie based (credentials: 'include' on the frontend fetch calls).
"""
import json
from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash

from db import get_db

auth_bp = Blueprint("auth", __name__)


def student_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "mobile": row["mobile"] or "",
    }


@auth_bp.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    name = (data.get("name") or (email.split("@")[0] if email else "Student")).strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400

    db = get_db()
    try:
        existing = db.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()
        if existing:
            return jsonify({"error": "An account with this email already exists."}), 409

        password_hash = generate_password_hash(password)
        cur = db.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student')",
            (name, email, password_hash),
        )
        user_id = cur.lastrowid

        # Give every new student an empty plan row up front so later
        # PUT /api/plan calls can always UPSERT against something.
        db.execute(
            "INSERT INTO learning_plans (user_id, roadmap_json) VALUES (?, '[]')",
            (user_id,),
        )
        db.commit()

        row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    finally:
        db.close()

    session.clear()
    session["user_id"] = user_id
    session["role"] = "student"
    session.permanent = True

    return jsonify({"student": student_to_dict(row)})


@auth_bp.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    try:
        row = db.execute(
            "SELECT * FROM users WHERE email = ? AND role = 'student'", (email,)
        ).fetchone()
    finally:
        db.close()

    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Incorrect email or password."}), 401

    session.clear()
    session["user_id"] = row["id"]
    session["role"] = "student"
    session.permanent = bool(data.get("rememberMe"))

    return jsonify({"student": student_to_dict(row)})


@auth_bp.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@auth_bp.get("/api/me")
def me():
    if session.get("role") != "student" or not session.get("user_id"):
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

    return jsonify({"student": student_to_dict(row)})


@auth_bp.put("/api/profile")
def update_profile():
    if session.get("role") != "student" or not session.get("user_id"):
        return jsonify({"error": "Not signed in."}), 401

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    mobile = (data.get("mobile") or "").strip()

    if not name or not email:
        return jsonify({"error": "Name and email are required."}), 400

    db = get_db()
    try:
        clash = db.execute(
            "SELECT id FROM users WHERE email = ? AND id != ?",
            (email, session["user_id"]),
        ).fetchone()
        if clash:
            return jsonify({"error": "That email is already in use."}), 409

        db.execute(
            "UPDATE users SET name = ?, email = ?, mobile = ? WHERE id = ?",
            (name, email, mobile, session["user_id"]),
        )
        db.commit()
        row = db.execute(
            "SELECT * FROM users WHERE id = ?", (session["user_id"],)
        ).fetchone()
    finally:
        db.close()

    return jsonify({"student": student_to_dict(row)})