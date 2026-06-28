"""SQLAlchemy ORM models for MediCoreOS."""
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # admin | doctor | patient
    status = db.Column(db.String(20), nullable=False, default="active")  # active | inactive
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    doctor = db.relationship("Doctor", uselist=False, back_populates="user",
                             cascade="all, delete-orphan")
    patient = db.relationship("Patient", uselist=False, back_populates="user",
                              cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "status": self.status,
        }


class Doctor(db.Model):
    __tablename__ = "doctors"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, unique=True)
    specialty = db.Column(db.String(120), default="")
    phone = db.Column(db.String(40), default="")

    user = db.relationship("User", back_populates="doctor")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else "",
            "email": self.user.email if self.user else "",
            "status": self.user.status if self.user else "active",
            "specialty": self.specialty,
            "phone": self.phone,
        }


class Patient(db.Model):
    __tablename__ = "patients"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, unique=True)
    patient_code = db.Column(db.String(40), unique=True, nullable=False)
    age = db.Column(db.Integer, default=0)
    gender = db.Column(db.String(20), default="")
    address = db.Column(db.String(255), default="")

    user = db.relationship("User", back_populates="patient")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else "",
            "email": self.user.email if self.user else "",
            "status": self.user.status if self.user else "active",
            "patient_code": self.patient_code,
            "age": self.age,
            "gender": self.gender,
            "address": self.address,
        }


class Appointment(db.Model):
    __tablename__ = "appointments"
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patients.id", ondelete="CASCADE"),
                           nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctors.id", ondelete="CASCADE"),
                          nullable=False)
    date = db.Column(db.String(20), nullable=False)
    time = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending|confirmed|cancelled|rejected
    reason = db.Column(db.String(255), default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    patient = db.relationship("Patient")
    doctor = db.relationship("Doctor")

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "doctor_id": self.doctor_id,
            "patient_name": self.patient.user.name if self.patient and self.patient.user else "",
            "doctor_name": self.doctor.user.name if self.doctor and self.doctor.user else "",
            "date": self.date,
            "time": self.time,
            "status": self.status,
            "reason": self.reason,
        }


class Prescription(db.Model):
    __tablename__ = "prescriptions"
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patients.id", ondelete="CASCADE"),
                           nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctors.id", ondelete="CASCADE"),
                          nullable=False)
    medication = db.Column(db.String(160), nullable=False)
    dosage = db.Column(db.String(120), default="")
    instructions = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    patient = db.relationship("Patient")
    doctor = db.relationship("Doctor")

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "doctor_id": self.doctor_id,
            "patient_name": self.patient.user.name if self.patient and self.patient.user else "",
            "doctor_name": self.doctor.user.name if self.doctor and self.doctor.user else "",
            "medication": self.medication,
            "dosage": self.dosage,
            "instructions": self.instructions,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Report(db.Model):
    __tablename__ = "reports"
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("patients.id", ondelete="CASCADE"),
                           nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctors.id", ondelete="CASCADE"),
                          nullable=False)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    patient = db.relationship("Patient")
    doctor = db.relationship("Doctor")

    def to_dict(self):
        return {
            "id": self.id,
            "patient_id": self.patient_id,
            "doctor_id": self.doctor_id,
            "patient_name": self.patient.user.name if self.patient and self.patient.user else "",
            "doctor_name": self.doctor.user.name if self.doctor and self.doctor.user else "",
            "title": self.title,
            "content": self.content,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Setting(db.Model):
    __tablename__ = "settings"
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column("key_name", db.String(80), unique=True, nullable=False)
    value = db.Column(db.String(500), default="")

    def to_dict(self):
        return {"id": self.id, "key": self.key, "value": self.value}
