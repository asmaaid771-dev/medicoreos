"""Authentication routes."""
from flask import Blueprint, request, jsonify
from models import db, User, Patient, Doctor
from auth import hash_password, verify_password, create_token
import uuid

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "patient").strip().lower()

    if role not in ("patient", "doctor"):
        return jsonify({"error": "Self-registration only allowed for patient or doctor"}), 400
    if not name or not email or len(password) < 6:
        return jsonify({"error": "name, email and password (min 6 chars) required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    user = User(name=name, email=email, password_hash=hash_password(password),
                role=role, status="active")
    db.session.add(user)
    db.session.flush()

    if role == "patient":
        code = "P-" + uuid.uuid4().hex[:8].upper()
        db.session.add(Patient(
            user_id=user.id,
            patient_code=code,
            age=int(data.get("age") or 0),
            gender=data.get("gender") or "",
            address=data.get("address") or "",
        ))
    else:  # doctor
        db.session.add(Doctor(
            user_id=user.id,
            specialty=data.get("specialty") or "",
            phone=data.get("phone") or "",
        ))
    db.session.commit()

    token = create_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(password, user.password_hash):
        return jsonify({"error": "Invalid credentials"}), 401
    if user.status != "active":
        return jsonify({"error": "Account is deactivated"}), 403
    token = create_token(user)
    return jsonify({"token": token, "user": user.to_dict()})
