"""Doctors CRUD."""
from flask import Blueprint, request, jsonify, g
from models import db, User, Doctor
from auth import login_required, roles_required, hash_password

bp = Blueprint("doctors", __name__, url_prefix="/api/doctors")


@bp.get("")
@login_required
def list_doctors():
    docs = Doctor.query.join(User).all()
    return jsonify([d.to_dict() for d in docs])


@bp.post("")
@roles_required("admin")
def create_doctor():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or "doctor123"
    if not name or not email:
        return jsonify({"error": "name and email required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists"}), 409
    user = User(name=name, email=email, password_hash=hash_password(password),
                role="doctor", status="active")
    db.session.add(user)
    db.session.flush()
    doc = Doctor(user_id=user.id,
                 specialty=data.get("specialty") or "",
                 phone=data.get("phone") or "")
    db.session.add(doc)
    db.session.commit()
    return jsonify(doc.to_dict()), 201


@bp.put("/<int:doc_id>")
@roles_required("admin")
def update_doctor(doc_id):
    doc = Doctor.query.get_or_404(doc_id)
    data = request.get_json(silent=True) or {}
    if "name" in data:
        doc.user.name = data["name"]
    if "email" in data:
        doc.user.email = data["email"].strip().lower()
    if "status" in data and data["status"] in ("active", "inactive"):
        doc.user.status = data["status"]
    if "specialty" in data:
        doc.specialty = data["specialty"]
    if "phone" in data:
        doc.phone = data["phone"]
    if data.get("password"):
        doc.user.password_hash = hash_password(data["password"])
    db.session.commit()
    return jsonify(doc.to_dict())


@bp.delete("/<int:doc_id>")
@roles_required("admin")
def delete_doctor(doc_id):
    doc = Doctor.query.get_or_404(doc_id)
    user = doc.user
    db.session.delete(doc)
    if user:
        db.session.delete(user)
    db.session.commit()
    return jsonify({"ok": True})
