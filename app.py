"""MediCoreOS - Flask entrypoint.

Run:
    pip install -r requirements.txt
    cp .env.example .env  (and edit DATABASE_URL for MySQL)
    python app.py
"""
import os
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS

from config import Config
from models import db, User, Setting
from auth import hash_password

from routes.auth_routes import bp as auth_bp
from routes.doctors import bp as doctors_bp
from routes.patients import bp as patients_bp
from routes.appointments import bp as appt_bp
from routes.prescriptions import bp as rx_bp
from routes.reports import bp as reports_bp
from routes.settings import bp as settings_bp, DEFAULTS


FRONTEND_DIR = os.path.normpath(
    os.path.join(os.path.dirname(__file__), "..", "frontend")
)


def create_app():
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    db.init_app(app)

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(doctors_bp)
    app.register_blueprint(patients_bp)
    app.register_blueprint(appt_bp)
    app.register_blueprint(rx_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(settings_bp)

    # Serve frontend
    @app.get("/")
    def root():
        return send_from_directory(FRONTEND_DIR, "index.html")

    @app.get("/<path:filename>")
    def static_files(filename):
        # Block path traversal
        safe = os.path.normpath(os.path.join(FRONTEND_DIR, filename))
        if not safe.startswith(FRONTEND_DIR):
            return jsonify({"error": "Not found"}), 404
        if os.path.isfile(safe):
            return send_from_directory(FRONTEND_DIR, filename)
        return send_from_directory(FRONTEND_DIR, "index.html")

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    with app.app_context():
        db.create_all()
        _seed(app)

    return app


def _seed(app):
    """Seed default admin + sample doctor/patient + settings."""
    # Settings defaults
    for k, v in DEFAULTS.items():
        if not Setting.query.filter_by(key=k).first():
            db.session.add(Setting(key=k, value=v))

    if not User.query.filter_by(email="admin@medicore.io").first():
        admin = User(
            name="System Administrator",
            email="admin@medicore.io",
            password_hash=hash_password("admin123"),
            role="admin",
            status="active",
        )
        db.session.add(admin)

    db.session.commit()


if __name__ == "__main__":
    app = create_app()
    port = int(os.getenv("PORT", "5001"))
    app.run(host="0.0.0.0", port=5001, debug=False)
