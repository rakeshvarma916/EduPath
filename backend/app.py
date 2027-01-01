import os
from datetime import timedelta

from flask import Flask, abort, send_from_directory
from flask_cors import CORS

from db import init_db
from auth import auth_bp
from plan import plan_bp
from admin import admin_bp
from ml import ml_bp
from tests import tests_bp
from freshquiz import freshquiz_bp
from career import career_bp

# Render sets this automatically on deployed services; locally it's unset,
# so cookies still work over plain http://localhost during development.
IS_PRODUCTION = bool(os.environ.get("RENDER") or os.environ.get("RAILWAY_ENVIRONMENT"))

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "dev-secret-change-this")

app.config.update(
    SESSION_COOKIE_SAMESITE="None" if IS_PRODUCTION else "Lax",
    SESSION_COOKIE_SECURE=IS_PRODUCTION,
    PERMANENT_SESSION_LIFETIME=timedelta(days=30),
)

# FRONTEND_ORIGIN: comma-separated list, e.g.
# "https://edupath-7805.onrender.com,http://localhost:5173"
CORS(
    app,
    supports_credentials=True,
    origins=os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173").split(","),
)

app.register_blueprint(auth_bp)
app.register_blueprint(plan_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(ml_bp)
app.register_blueprint(tests_bp)
app.register_blueprint(freshquiz_bp)
app.register_blueprint(career_bp)
init_db()

# Render checks this endpoint before making a new deployment live.
@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "EduPath backend is running"}


# The built React app lives beside the backend directory.
DIST_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dist")


@app.get("/")
def frontend_index():
    return send_from_directory(DIST_DIR, "index.html")


@app.get("/admin", strict_slashes=False)
def frontend_admin():
    return frontend_index()


@app.get("/<path:filename>")
def frontend_file(filename):
    if filename == "api" or filename.startswith("api/"):
        abort(404)
    return send_from_directory(DIST_DIR, filename)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
