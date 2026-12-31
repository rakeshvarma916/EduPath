# Paste this into backend/app.py, anywhere ABOVE the `if __name__ == "__main__":`
# line, then restart Flask. It uses your file's own get_db_connection() helper.
#
# Your repo copy of app.py has no admin routes, so I couldn't see how admin login
# stores the session or what the admin table is called. This route works that out
# itself; if it can't, the browser now shows the exact reason instead of the
# generic "cannot reach the server" message.

import traceback


def _find_admin_table(connection):
    rows = connection.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE '%admin%'"
    ).fetchall()
    return rows[0]["name"] if rows else None


@app.post("/api/admin/change-password")
def admin_change_password():
    try:
        data = request.get_json(silent=True) or {}
        current = data.get("currentPassword")
        new = data.get("newPassword")

        if not isinstance(current, str) or not isinstance(new, str):
            return jsonify({"error": "Enter your current and new password."}), 400
        if len(new) < 8:
            return jsonify({"error": "New password must be at least 8 characters."}), 400
        if new == current:
            return jsonify(
                {"error": "Choose a password that is different from the current one."}
            ), 400

        # Whatever key your admin login stores in the session.
        admin_id = session.get("admin_id") or session.get("admin")
        if admin_id is None:
            print("change-password: no admin in session. Session keys:", list(session.keys()))
            return jsonify({"error": "Please sign in again."}), 401

        with get_db_connection() as connection:
            table = _find_admin_table(connection)
            if table is None:
                return jsonify({"error": "No admin table found in the database."}), 500

            row = connection.execute(
                f"SELECT id, password_hash FROM {table} WHERE id = ?", (admin_id,)
            ).fetchone()

            if row is None or not check_password_hash(row["password_hash"], current):
                return jsonify({"error": "Current password is incorrect."}), 403

            connection.execute(
                f"UPDATE {table} SET password_hash = ? WHERE id = ?",
                (generate_password_hash(new), row["id"]),
            )

        return jsonify({"ok": True})
    except Exception as error:  # show the real problem instead of a CORS-less 500
        traceback.print_exc()
        return jsonify({"error": f"Server error: {error}"}), 500