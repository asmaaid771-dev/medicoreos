"""Settings + stats (admin)."""
from flask import Blueprint, request, jsonify
from sqlalchemy import func
from models import db, Setting, User, Doctor, Patient, Appointment
from auth import login_required, roles_required

bp = Blueprint("settings", __name__, url_prefix="/api")


DEFAULTS = {
    "hospital_name": "MediCoreOS General Hospital",
    "email": "contact@medicoreos.local",
    "phone": "+1 (555) 010-0000",
    "working_hours": "Mon-Fri 08:00-18:00, Sat 09:00-13:00",
    "theme": "light",
    "language": "en",
}


def _ensure_defaults():
    for k, v in DEFAULTS.items():
        if not Setting.query.filter_by(key=k).first():
            db.session.add(Setting(key=k, value=v))
    db.session.commit()


@bp.get("/settings")
@login_required
def get_settings():
    _ensure_defaults()
    rows = Setting.query.all()
    return jsonify({s.key: s.value for s in rows})


@bp.put("/settings")
@roles_required("admin")
def update_settings():
    data = request.get_json(silent=True) or {}
    _ensure_defaults()
    for k, v in data.items():
        s = Setting.query.filter_by(key=k).first()
        if s:
            s.value = str(v)
        else:
            db.session.add(Setting(key=k, value=str(v)))
    db.session.commit()
    rows = Setting.query.all()
    return jsonify({s.key: s.value for s in rows})


@bp.get("/stats")
@roles_required("admin")
def stats():
    return jsonify({
        "users": User.query.count(),
        "doctors": Doctor.query.count(),
        "patients": Patient.query.count(),
        "appointments": Appointment.query.count(),
        "pending": Appointment.query.filter_by(status="pending").count(),
        "confirmed": Appointment.query.filter_by(status="confirmed").count(),
        "cancelled": Appointment.query.filter_by(status="cancelled").count(),
        "active_users": User.query.filter_by(status="active").count(),
        "inactive_users": User.query.filter_by(status="inactive").count(),
    })
