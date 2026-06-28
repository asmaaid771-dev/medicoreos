"""Medical reports."""
from flask import Blueprint, request, jsonify, g
from models import db, Report, Patient, Doctor, Appointment
from auth import login_required, roles_required

bp = Blueprint("reports", __name__, url_prefix="/api/reports")


@bp.get("")
@login_required
def list_reports():
    user = g.current_user
    q = Report.query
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
    rows = q.order_by(Report.id.desc()).all()
    return jsonify([r.to_dict() for r in rows])


@bp.post("")
@roles_required("doctor", "admin")
def create_report():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    patient_id = data.get("patient_id")
    title = (data.get("title") or "").strip()
    if not patient_id or not title:
        return jsonify({"error": "patient_id and title required"}), 400
    if not Patient.query.get(patient_id):
        return jsonify({"error": "Patient not found"}), 404

    if user.role == "doctor":
        doctor_id = user.doctor.id
        if not Appointment.query.filter_by(doctor_id=doctor_id, patient_id=patient_id).first():
            return jsonify({"error": "Patient not assigned to you"}), 403
    else:
        doctor_id = data.get("doctor_id")
        if not doctor_id or not Doctor.query.get(doctor_id):
            return jsonify({"error": "doctor_id required"}), 400

    r = Report(patient_id=patient_id, doctor_id=doctor_id,
               title=title, content=data.get("content") or "")
    db.session.add(r)
    db.session.commit()
    return jsonify(r.to_dict()), 201
