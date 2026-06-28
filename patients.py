"""Patients CRUD with RBAC."""
import uuid
from flask import Blueprint, request, jsonify, g
from models import db, User, Patient, Doctor, Appointment
from auth import login_required, roles_required, hash_password

bp = Blueprint("patients", __name__, url_prefix="/api/patients")


def _doctor_can_see_patient(doctor: Doctor, patient: Patient) -> bool:
    return Appointment.query.filter_by(doctor_id=doctor.id, patient_id=patient.id).first() is not None


@bp.get("")
@login_required
def list_patients():
    user = g.current_user
    if user.role == "admin":
        rows = Patient.query.join(User).all()
        return jsonify([p.to_dict() for p in rows])
    if user.role == "doctor":
        if not user.doctor:
            return jsonify([])
        # Only patients assigned via appointments
        pids = [a.patient_id for a in Appointment.query.filter_by(doctor_id=user.doctor.id).all()]
        if not pids:
            return jsonify([])
        rows = Patient.query.filter(Patient.id.in_(set(pids))).all()
        return jsonify([p.to_dict() for p in rows])
    if user.role == "patient":
        return jsonify([user.patient.to_dict()] if user.patient else [])
    return jsonify({"error": "Forbidden"}), 403


@bp.post("")
@roles_required("admin")
def create_patient():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or "patient123"
    if not name or not email:
        return jsonify({"error": "name and email required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists"}), 409
    user = User(name=name, email=email, password_hash=hash_password(password),
                role="patient", status="active")
    db.session.add(user)
    db.session.flush()
    p = Patient(
        user_id=user.id,
        patient_code="P-" + uuid.uuid4().hex[:8].upper(),
        age=int(data.get("age") or 0),
        gender=data.get("gender") or "",
        address=data.get("address") or "",
    )
    db.session.add(p)
    db.session.commit()
    return jsonify(p.to_dict()), 201


@bp.put("/<int:pid>")
@login_required
def update_patient(pid):
    p = Patient.query.get_or_404(pid)
    user = g.current_user
    # Admin can edit anyone. Patient can edit only self.
    if user.role == "patient":
        if not user.patient or user.patient.id != p.id:
            return jsonify({"error": "Forbidden"}), 403
    elif user.role != "admin":
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    if "name" in data:
        p.user.name = data["name"]
    if "email" in data and user.role == "admin":
        p.user.email = data["email"].strip().lower()
    if "status" in data and user.role == "admin" and data["status"] in ("active", "inactive"):
        p.user.status = data["status"]
    if "age" in data:
        try:
            p.age = int(data["age"])
        except Exception:
            pass
    if "gender" in data:
        p.gender = data["gender"]
    if "address" in data:
        p.address = data["address"]
    if data.get("password"):
        p.user.password_hash = hash_password(data["password"])
    db.session.commit()
    return jsonify(p.to_dict())


@bp.delete("/<int:pid>")
@roles_required("admin")
def delete_patient(pid):
    p = Patient.query.get_or_404(pid)
    user = p.user
    db.session.delete(p)
    if user:
        db.session.delete(user)
    db.session.commit()
    return jsonify({"ok": True})
