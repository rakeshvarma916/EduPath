import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import timedelta
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory, session
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "dist"

app = Flask(
    __name__,
    static_folder=str(FRONTEND_DIST),
    static_url_path="",
)

app.config.update(
    # We will set a stable secret on the host before deploying.
    SECRET_KEY=os.environ.get("EDUPATH_SECRET_KEY") or secrets.token_hex(32),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    # Local development uses HTTP; the host will enable this for HTTPS.
    SESSION_COOKIE_SECURE=(
        os.environ.get("EDUPATH_COOKIE_SECURE", "false").lower() == "true"
    ),
    PERMANENT_SESSION_LIFETIME=timedelta(days=30),
)

CORS(
    app,
    resources={r"/api/*": {"origins": "http://localhost:5173"}},
    supports_credentials=True,
)

DATABASE_PATH = Path(__file__).with_name("edupath.db")


@app.get("/")
def serve_frontend():
    return send_from_directory(FRONTEND_DIST, "index.html")


@contextmanager
def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def initialize_database():
    with get_db_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                mobile TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        # Add the mobile column to existing databases without deleting accounts.
        columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(students)").fetchall()
        }

        if "mobile" not in columns:
            connection.execute(
                "ALTER TABLE students ADD COLUMN mobile TEXT NOT NULL DEFAULT ''"
            )


def student_response(student):
    return {
        "id": student["id"],
        "name": student["name"],
        "email": student["email"],
        "mobile": student["mobile"] or "",
    }


@app.get("/api/health")
def health_check():
    return jsonify(
        {
            "status": "ok",
            "message": "EduPath backend is running",
        }
    )


@app.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}
    email = data.get("email")
    password = data.get("password")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Enter an email address and password."}), 400

    email = email.strip().lower()

    if "@" not in email:
        return jsonify({"error": "Enter a valid email address."}), 400

    if len(password) < 8:
        return jsonify({"error": "Your password must be at least 8 characters."}), 400

    name = re.sub(r"[._-]+", " ", email.split("@", 1)[0]).title()
    password_hash = generate_password_hash(password)

    try:
        with get_db_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO students (name, email, password_hash)
                VALUES (?, ?, ?)
                """,
                (name or "Student", email, password_hash),
            )

            student = connection.execute(
                """
                SELECT id, name, email, mobile
                FROM students
                WHERE id = ?
                """,
                (cursor.lastrowid,),
            ).fetchone()
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with that email already exists."}), 409

    session["student_id"] = student["id"]

    return jsonify({"student": student_response(student)}), 201


@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    email = data.get("email")
    password = data.get("password")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Enter your email and password."}), 400

    email = email.strip().lower()

    with get_db_connection() as connection:
        student = connection.execute(
            """
            SELECT id, name, email, mobile, password_hash
            FROM students
            WHERE email = ?
            """,
            (email,),
        ).fetchone()

    if student is None or not check_password_hash(student["password_hash"], password):
        return jsonify({"error": "Email or password is incorrect."}), 401

    session["student_id"] = student["id"]
    session.permanent = bool(data.get("rememberMe"))

    return jsonify({"student": student_response(student)})


@app.get("/api/me")
def current_student():
    student_id = session.get("student_id")

    if student_id is None:
        return jsonify({"error": "You are not logged in."}), 401

    with get_db_connection() as connection:
        student = connection.execute(
            """
            SELECT id, name, email, mobile
            FROM students
            WHERE id = ?
            """,
            (student_id,),
        ).fetchone()

    if student is None:
        session.clear()
        return jsonify({"error": "Account not found."}), 401

    return jsonify({"student": student_response(student)})


@app.put("/api/profile")
def update_profile():
    student_id = session.get("student_id")

    if student_id is None:
        return jsonify({"error": "Please sign in again."}), 401

    data = request.get_json(silent=True) or {}
    name = data.get("name")
    email = data.get("email")
    mobile = data.get("mobile", "")

    if not all(isinstance(value, str) for value in (name, email, mobile)):
        return jsonify({"error": "Enter valid profile details."}), 400

    name = name.strip()
    email = email.strip().lower()
    mobile = mobile.strip()

    if not name:
        return jsonify({"error": "Student name cannot be empty."}), 400

    if "@" not in email:
        return jsonify({"error": "Enter a valid email address."}), 400

    try:
        with get_db_connection() as connection:
            connection.execute(
                """
                UPDATE students
                SET name = ?, email = ?, mobile = ?
                WHERE id = ?
                """,
                (name, email, mobile, student_id),
            )

            student = connection.execute(
                """
                SELECT id, name, email, mobile
                FROM students
                WHERE id = ?
                """,
                (student_id,),
            ).fetchone()
    except sqlite3.IntegrityError:
        return jsonify({"error": "That email address is already in use."}), 409

    if student is None:
        session.clear()
        return jsonify({"error": "Account not found."}), 401

    return jsonify({"student": student_response(student)})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"message": "You have been logged out."})


initialize_database()


if __name__ == "__main__":
    app.run(debug=True, port=5000)