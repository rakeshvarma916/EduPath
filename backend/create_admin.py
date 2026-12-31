"""Run this once (locally, or via Render's Shell tab) to create or reset an
admin account. This is intentionally NOT an API endpoint - admins are never
created through the website itself.

Usage:
    python create_admin.py admin@edupath.com SomeStrongPassword "Admin Name"
"""
import sys

from werkzeug.security import generate_password_hash

from db import get_db, init_db


def main():
    if len(sys.argv) < 3:
        print("Usage: python create_admin.py <email> <password> [name]")
        sys.exit(1)

    email = sys.argv[1].strip().lower()
    password = sys.argv[2]
    name = sys.argv[3] if len(sys.argv) > 3 else "Admin"

    if len(password) < 8:
        print("Password must be at least 8 characters.")
        sys.exit(1)

    init_db()
    db = get_db()
    try:
        existing = db.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()

        if existing:
            db.execute(
                "UPDATE users SET password_hash = ?, role = 'admin', name = ? WHERE email = ?",
                (generate_password_hash(password), name, email),
            )
            print(f"Updated existing account {email} to admin.")
        else:
            db.execute(
                "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
                (name, email, generate_password_hash(password)),
            )
            print(f"Created admin account {email}.")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()