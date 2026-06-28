"""Appointment routes with RBAC."""
from flask import Blueprint, request, jsonify, g
from models import db, Appointment, Patient, Doctor
from auth import login_required, roles_required

bp = Blueprint("appointments", __name__, url_prefix="/api/appointments")


@bp.get("")
@login_required
def list_appointments():
    user = g.current_user
    q = Appointment.query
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
    rows = q.order_by(Appointment.date.desc(), Appointment.time.desc()).all()
    return jsonify([a.to_dict() for a in rows])


@bp.post("")
@login_required
def create_appointment():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    doctor_id = data.get("doctor_id")
    date = (data.get("date") or "").strip()
    time = (data.get("time") or "").strip()
    reason = data.get("reason") or ""
    if not doctor_id or not date or not time:
        return jsonify({"error": "doctor_id, date and time required"}), 400

    if user.role == "patient":
        if not user.patient:
            return jsonify({"error": "Patient profile missing"}), 400
        patient_id = user.patient.id
    elif user.role == "admin":
        patient_id = data.get("patient_id")
        if not patient_id:
            return jsonify({"error": "patient_id required"}), 400
    else:
        return jsonify({"error": "Only patients/admin can book"}), 403

    if not Doctor.query.get(doctor_id):
        return jsonify({"error": "Doctor not found"}), 404
    if not Patient.query.get(patient_id):
        return jsonify({"error": "Patient not found"}), 404

    appt = Appointment(patient_id=patient_id, doctor_id=doctor_id,
                       date=date, time=time, status="pending", reason=reason)
    db.session.add(appt)
    db.session.commit()
    return jsonify(appt.to_dict()), 201


@bp.put("/<int:aid>/status")
@login_required
def change_status(aid):
    a = Appointment.query.get_or_404(aid)
    user = g.current_user
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").lower()

    if new_status not in ("pending", "confirmed", "cancelled", "rejected"):
        return jsonify({"error": "Invalid status"}), 400

    if user.role == "doctor":
        if not user.doctor or user.doctor.id != a.doctor_id:
            return jsonify({"error": "Forbidden"}), 403
        if new_status not in ("confirmed", "rejected", "cancelled"):
            return jsonify({"error": "Doctors may only confirm/reject/cancel"}), 403
    elif user.role == "patient":
        if not user.patient or user.patient.id != a.patient_id:
            return jsonify({"error": "Forbidden"}), 403
        if new_status != "cancelled":
            return jsonify({"error": "Patients may only cancel"}), 403
    elif user.role != "admin":
        return jsonify({"error": "Forbidden"}), 403

    a.status = new_status
    db.session.commit()
    return jsonify(a.to_dict())


@bp.put("/<int:aid>/reschedule")
@login_required
def reschedule(aid):
    a = Appointment.query.get_or_404(aid)
    user = g.current_user
    data = request.get_json(silent=True) or {}
    date = (data.get("date") or "").strip()
    time = (data.get("time") or "").strip()
    if not date or not time:
        return jsonify({"error": "date and time required"}), 400

    if user.role == "doctor":
        if not user.doctor or user.doctor.id != a.doctor_id:
            return jsonify({"error": "Forbidden"}), 403
    elif user.role == "patient":
        if not user.patient or user.patient.id != a.patient_id:
            return jsonify({"error": "Forbidden"}), 403
    elif user.role != "admin":
        return jsonify({"error": "Forbidden"}), 403

    a.date = date
    a.time = time
    a.status = "pending"
    db.session.commit()
    return jsonify(a.to_dict())
