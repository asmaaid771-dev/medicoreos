"""Prescriptions CRUD."""
from flask import Blueprint, request, jsonify, g
from models import db, Prescription, Patient, Doctor, Appointment
from auth import login_required, roles_required

bp = Blueprint("prescriptions", __name__, url_prefix="/api/prescriptions")


@bp.get("")
@login_required
def list_rx():
    user = g.current_user
    q = Prescription.query
    if user.role == "doctor":
        if not user.doctor:
            return jsonify([])
        q = q.filter_by(doctor_id=user.doctor.id)
    elif user.role == "patient":
        if not user.patient:
            return jsonify([])
        q = q.filter_by(patient_id=user.patient.id)
    elif user.role != "admin":
        return jsonify({"error": "Forbidden"}), 403
    rows = q.order_by(Prescription.id.desc()).all()
    return jsonify([r.to_dict() for r in rows])


@bp.post("")
@roles_required("doctor", "admin")
def create_rx():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    patient_id = data.get("patient_id")
    medication = (data.get("medication") or "").strip()
    if not patient_id or not medication:
        return jsonify({"error": "patient_id and medication required"}), 400
    if not Patient.query.get(patient_id):
        return jsonify({"error": "Patient not found"}), 404

    if user.role == "doctor":
        doctor_id = user.doctor.id
        # Ensure doctor is connected to patient via at least one appointment
        if not Appointment.query.filter_by(doctor_id=doctor_id, patient_id=patient_id).first():
            return jsonify({"error": "Patient not assigned to you"}), 403
    else:
        doctor_id = data.get("doctor_id")
        if not doctor_id or not Doctor.query.get(doctor_id):
            return jsonify({"error": "doctor_id required"}), 400

    r = Prescription(
        patient_id=patient_id,
        doctor_id=doctor_id,
        medication=medication,
        dosage=data.get("dosage") or "",
        instructions=data.get("instructions") or "",
    )
    db.session.add(r)
    db.session.commit()
    return jsonify(r.to_dict()), 201


@bp.put("/<int:rid>")
@roles_required("doctor", "admin")
def update_rx(rid):
    r = Prescription.query.get_or_404(rid)
    user = g.current_user
    if user.role == "doctor" and (not user.doctor or user.doctor.id != r.doctor_id):
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json(silent=True) or {}
    for f in ("medication", "dosage", "instructions"):
        if f in data:
            setattr(r, f, data[f])
    db.session.commit()
    return jsonify(r.to_dict())


@bp.delete("/<int:rid>")
@roles_required("doctor", "admin")
def delete_rx(rid):
    r = Prescription.query.get_or_404(rid)
    user = g.current_user
    if user.role == "doctor" and (not user.doctor or user.doctor.id != r.doctor_id):
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(r)
    db.session.commit()
    return jsonify({"ok": True})
