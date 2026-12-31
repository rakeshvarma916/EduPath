import os
from datetime import timedelta

from flask import Flask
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
IS_PRODUCTION = bool(os.environ.get("RENDER"))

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

# --- If you already serve the built React app from this same Flask process
# (single Render web service), add a catch-all static route here so that
# visiting /admin directly loads the SPA instead of 404ing. Example, if your
# Vite build output lives in a "dist" folder next to this file:
#
# from flask import send_from_directory
#
# @app.route("/", defaults={"path": ""})
# @app.route("/<path:path>")
# def serve_frontend(path):
#     dist_dir = os.path.join(os.path.dirname(__file__), "dist")
#     full_path = os.path.join(dist_dir, path)
#     if path and os.path.exists(full_path):
#         return send_from_directory(dist_dir, path)
#     return send_from_directory(dist_dir, "index.html")

if __name__ == "__main__":
    app.run(debug=True, port=5000)
