"""Seed sample doctors / patients / appointments for demos."""
from app import create_app
from models import db, User, Doctor, Patient, Appointment, Prescription, Report
from auth import hash_password
import uuid


def get_or_create_user(name, email, role, password="changeme123"):
    u = User.query.filter_by(email=email).first()
    if u:
        return u
    u = User(name=name, email=email,
            password_hash=hash_password(password),
            role=role, status="active")
    db.session.add(u); db.session.flush()
    return u


def main():
    app = create_app()
    with app.app_context():
        # Doctors
        doctors_data = [
            ("Sarah Connor", "sarah@medicore.io", "Cardiology", "+1-555-1001"),
            ("James Wilson", "james@medicore.io", "Neurology", "+1-555-1002"),
            ("Lina Haddad", "lina@medicore.io", "Pediatrics", "+1-555-1003"),
        ]
        doctors = []
        for name, email, spec, phone in doctors_data:
            u = get_or_create_user(name, email, "doctor", "doctor123")
            d = Doctor.query.filter_by(user_id=u.id).first()
            if not d:
                d = Doctor(user_id=u.id, specialty=spec, phone=phone)
                db.session.add(d); db.session.flush()
            doctors.append(d)

        # Patients
        patients_data = [
            ("Alice Brown", "alice@medicore.io", 32, "Female", "12 Pine St"),
            ("Bob Smith", "bob@medicore.io", 45, "Male", "44 Oak Ave"),
            ("Carlos Diaz", "carlos@medicore.io", 27, "Male", "9 Cedar Rd"),
        ]
        patients = []
        for name, email, age, gender, addr in patients_data:
            u = get_or_create_user(name, email, "patient", "patient123")
            p = Patient.query.filter_by(user_id=u.id).first()
            if not p:
                p = Patient(user_id=u.id, patient_code="P-" + uuid.uuid4().hex[:8].upper(),
                            age=age, gender=gender, address=addr)
                db.session.add(p); db.session.flush()
            patients.append(p)

        # Appointments
        sample = [
            (patients[0], doctors[0], "2026-06-25", "10:00", "Routine cardio check", "confirmed"),
            (patients[1], doctors[1], "2026-06-26", "14:30", "Migraine consult", "pending"),
            (patients[2], doctors[2], "2026-06-27", "09:15", "Child wellness visit", "pending"),
            (patients[0], doctors[1], "2026-07-02", "11:00", "Follow-up", "pending"),
        ]
        for p, d, dt, tm, reason, status in sample:
            exists = Appointment.query.filter_by(patient_id=p.id, doctor_id=d.id,
                                                 date=dt, time=tm).first()
            if not exists:
                db.session.add(Appointment(patient_id=p.id, doctor_id=d.id,
                                          date=dt, time=tm, reason=reason, status=status))

        db.session.commit()

        # Prescription + report demos
        if not Prescription.query.first():
            db.session.add(Prescription(
                patient_id=patients[0].id, doctor_id=doctors[0].id,
                medication="Atenolol 50mg",
                dosage="1 tablet daily",
                instructions="Take in the morning with water."))
        if not Report.query.first():
            db.session.add(Report(
                patient_id=patients[0].id, doctor_id=doctors[0].id,
                title="Cardio Evaluation",
                content="Normal sinus rhythm. BP 120/80. Continue monitoring."))
        db.session.commit()
        print("Seeded sample data.")
        print("Logins:")
        print("  Admin:   admin@medicore.io / admin123")
        print("  Doctor:  sarah@medicore.io / doctor123")
        print("  Patient: alice@medicore.io / patient123")


if __name__ == "__main__":
    main()
