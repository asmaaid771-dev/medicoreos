# MediCoreOS — Hospital Management System

A clean, production-ready hospital management system with **role-based dashboards**, full CRUD, JWT auth, and multi-language support (EN / FR / AR with RTL).

## Stack
- **Backend:** Python + Flask, SQLAlchemy, PyJWT, bcrypt
- **Database:** MySQL / MariaDB (recommended) — SQLite supported for quick local dev
- **Frontend:** HTML + CSS + Vanilla JavaScript (no frameworks)

## Features

### Administrator
- Add / Edit / Delete doctors and patients
- Activate / Deactivate any user
- View all appointments
- Statistics dashboard
- Manage hospital settings (name, email, phone, hours, theme, language)

### Doctor
- Register / Login
- See only patients assigned through appointments
- Accept / Reject / Reschedule appointments
- Create / Edit / Delete prescriptions
- Create medical reports

### Patient
- Register / Login
- Book, cancel, or reschedule own appointments
- View prescriptions & reports
- Update personal profile

### Security (enforced backend-side)
- JWT bearer token auth
- bcrypt password hashing
- Strict RBAC via Flask decorators (`@login_required`, `@roles_required`)
- Doctors cannot access other doctors' patients
- Patients can only access their own data
- Returns HTTP 403 on unauthorized access

## Project structure
```
medicoreos/
├── backend/
│   ├── app.py              # Flask entrypoint
│   ├── config.py
│   ├── models.py           # SQLAlchemy models (users, doctors, patients,
│   │                       #   appointments, prescriptions, reports, settings)
│   ├── auth.py             # JWT + bcrypt + RBAC decorators
│   ├── routes/
│   │   ├── auth_routes.py
│   │   ├── doctors.py
│   │   ├── patients.py
│   │   ├── appointments.py
│   │   ├── prescriptions.py
│   │   ├── reports.py
│   │   └── settings.py
│   ├── schema.sql          # MySQL schema (if you prefer manual provisioning)
│   ├── seed.py             # Optional: sample doctors / patients / appointments
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── login.html
    ├── register.html
    ├── admin.html
    ├── doctor.html
    ├── patient.html
    ├── css/style.css
    └── js/
        ├── i18n.js         # EN / FR / AR dictionaries (with RTL)
        ├── api.js          # fetch wrapper, auth, toast, modal helpers
        ├── admin.js
        ├── doctor.js
        └── patient.js
```

## Setup

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
```

### 2. Configure database
Edit `.env`:

For **MySQL / MariaDB** (recommended):
```
DATABASE_URL=mysql+pymysql://USER:PASSWORD@localhost:3306/medicoreos
```
Create the DB:
```bash
mysql -u root -p < schema.sql
```
(Or skip `schema.sql` — SQLAlchemy will auto-create tables on first run.)

For **SQLite** (zero-config dev):
```
DATABASE_URL=sqlite:///medicoreos.db
```

### 3. Run
```bash
python app.py
# Optional: load demo data
python seed.py
```
Open <http://localhost:5000>

## Default accounts (after seed.py)
| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@medicore.io      | admin123    |
| Doctor  | sarah@medicore.io      | doctor123   |
| Patient | alice@medicore.io      | patient123  |

## API summary

### Auth
- `POST /api/auth/register`  — public (patient or doctor)
- `POST /api/auth/login`

### Doctors
- `GET  /api/doctors`          — any authenticated user
- `POST /api/doctors`          — admin
- `PUT  /api/doctors/<id>`     — admin
- `DELETE /api/doctors/<id>`   — admin

### Patients
- `GET  /api/patients`         — admin sees all; doctor sees assigned; patient sees self
- `POST /api/patients`         — admin
- `PUT  /api/patients/<id>`    — admin or owning patient
- `DELETE /api/patients/<id>`  — admin

### Appointments
- `GET  /api/appointments`               — scoped by role
- `POST /api/appointments`               — patient (self) or admin
- `PUT  /api/appointments/<id>/status`   — admin / assigned doctor / owning patient (cancel only)
- `PUT  /api/appointments/<id>/reschedule`

### Prescriptions
- `GET  /api/prescriptions`         — scoped by role
- `POST /api/prescriptions`         — assigned doctor or admin
- `PUT  /api/prescriptions/<id>`    — owning doctor or admin
- `DELETE /api/prescriptions/<id>`  — owning doctor or admin

### Reports
- `GET  /api/reports`   — scoped by role
- `POST /api/reports`   — assigned doctor or admin

### Settings / Stats
- `GET  /api/settings`
- `PUT  /api/settings`   — admin
- `GET  /api/stats`      — admin

## Languages
Switch in the navbar (EN / FR / AR). Arabic automatically activates RTL layout.
