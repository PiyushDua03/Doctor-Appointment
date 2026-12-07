# DoctorP — Full-Stack Doctor Appointment Booking Platform

DoctorP is a full-stack healthcare appointment booking and clinic management platform built with **Node.js**, **Express**, **MongoDB (Mongoose)**, and a modular **HTML5 / CSS3 / Vanilla JavaScript** frontend following an MVC architecture.

Patients can discover doctors on an interactive map, evaluate symptoms via a built-in triage assistant, reserve real-time time slots without double-booking, manage medical records, join WebRTC telehealth consultations, and view printable prescriptions. Doctors and administrators get dedicated role-based workspaces for schedules, OPD queues, approvals, and platform oversight.

---

## Features

- **Doctor Discovery & Clinic Map:** Filter verified specialists by specialty, city, and availability with an interactive [Leaflet](https://leafletjs.com/) clinic map (`frontend/js/doctors.js`, `GET /api/doctors/map`).
- **Real-Time Slot Locking & Conflict Protection:** Temporary 5-minute slot holds (`POST /api/doctors/slots/lock`) and server-side atomic conflict validation (`POST /api/appointments`) prevent double-bookings.
- **AI Symptom Checker & Triage:** Keyword-based symptom evaluator that recommends clinical specialties and urgency levels (`POST /api/symptoms/check`).
- **Role-Based Portals:**
  - **Patient Portal (`patient-dashboard.html`):** Upcoming/past bookings, digital appointment passes, medical records vault, verified doctor reviews, and Google Calendar export.
  - **Doctor Workspace (`doctor-dashboard.html`):** Appointment status workflow, OPD queue management, recurring/batch slot generation, and patient record access.
  - **Admin Console (`admin-dashboard.html`):** Platform metrics, doctor onboarding/verification approvals, and global user/appointment management.
- **Telehealth & Digital Prescriptions:** In-browser WebRTC video consultation signaling (`/api/telehealth/signal`) and printable prescription sheets (`frontend/js/prescription.js`).
- **1-Click Demo Login:** Quick demo login tabs on `login.html` for instant evaluation across Admin, Doctor, and Patient roles.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3 (Custom Properties), Vanilla JavaScript (ES6+), Leaflet.js, Google Fonts |
| **Backend** | Node.js, Express.js (v4), MVC Architecture |
| **Database** | MongoDB / MongoDB Atlas, Mongoose ODM |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator` |
| **Testing & Docs** | Node integration test suite (`backend/tests/api.test.js`), Postman Collection (`docs/`) |

---

## Project Structure

```text
Doctor-p/
├── backend/                        # Express REST API & MVC backend
│   ├── config/
│   │   └── db.js                   # MongoDB connection setup
│   ├── controllers/                # Route business logic
│   │   ├── adminController.js
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── patientController.js
│   │   ├── reviewController.js
│   │   └── symptomController.js
│   ├── middleware/                 # Auth, RBAC, validation, error handling
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── validateRequest.js
│   ├── models/                     # Mongoose schemas & indexes
│   │   ├── Appointment.js
│   │   ├── DoctorProfile.js
│   │   ├── MedicalRecord.js
│   │   ├── Review.js
│   │   ├── Slot.js
│   │   ├── Symptom.js
│   │   └── User.js
│   ├── routes/                     # Express API routers
│   │   ├── adminRoutes.js
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── patientRoutes.js
│   │   ├── reviewRoutes.js
│   │   ├── symptomRoutes.js
│   │   └── telehealthRoutes.js
│   ├── scripts/
│   │   └── seedDoctors.js          # Database seeder (users, doctors, slots, symptoms)
│   ├── tests/
│   │   └── api.test.js             # Automated API integration tests
│   ├── utils/
│   │   └── generateToken.js        # JWT helper
│   ├── app.js                      # Express app, middleware & static serving
│   ├── server.js                   # HTTP server & DB bootstrap
│   ├── package.json
│   └── .env.example
│
├── frontend/                       # Static client application
│   ├── css/
│   │   ├── style.css               # Design system & layout styles
│   │   └── custom.css              # Modal, prescription & print styles
│   ├── js/                         # Modular frontend scripts
│   │   ├── config.js               # API base URL resolution
│   │   ├── api.js                  # Fetch wrapper & toast notifications
│   │   ├── auth.js                 # Session state & role guards
│   │   ├── navbar.js               # Role-aware navigation & SOS links
│   │   ├── home.js                 # Landing page & symptom checker
│   │   ├── doctors.js              # Doctor directory, filters & Leaflet map
│   │   ├── doctor-details.js       # Profile, live slots & booking flow
│   │   ├── login.js                # Sign in & 1-click demo accounts
│   │   ├── register.js             # Patient & doctor registration
│   │   ├── patient-dashboard.js    # Patient portal & records vault
│   │   ├── doctor-dashboard.js     # Doctor schedule & OPD queue
│   │   ├── admin-dashboard.js      # Admin analytics & doctor verification
│   │   ├── calendar.js             # Google Calendar export
│   │   ├── payment-gateway.js      # Checkout modal
│   │   ├── prescription.js         # Digital prescription viewer
│   │   └── telehealth.js           # WebRTC video consultation client
│   ├── index.html
│   ├── doctors.html
│   ├── doctor-details.html
│   ├── login.html
│   ├── register.html
│   ├── patient-dashboard.html
│   ├── doctor-dashboard.html
│   ├── admin-dashboard.html
│   ├── my-appointments.html
│   ├── package.json
│   └── .env.example
│
├── docs/                           # API specs & Postman assets
│   ├── API_DOCUMENTATION.md
│   ├── POSTMAN_TESTING.md
│   ├── doctor_appointment.postman_collection.json
│   └── doctor_appointment_documentation.md
│
├── package.json                    # Root convenience scripts (--prefix backend/frontend)
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local Community Server or MongoDB Atlas connection string)

### 1. Install Dependencies

From the repository root:

```bash
npm run setup
```

*(Or directly inside `backend/`: `cd backend && npm install`.)*

### 2. Configure Environment Variables

Copy the example environment file into `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Update `backend/.env` with your values:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Runtime environment (`development` or `production`) | `development` |
| `MONGODB_URI` | Local MongoDB or MongoDB Atlas URI | `mongodb://127.0.0.1:27017/doctorp` |
| `JWT_SECRET` | Secret key used to sign JWTs | `replace_with_secure_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |

### 3. Seed Sample Data

Populate demo accounts (Admin, Doctors, Patient), 12 doctor profiles, time slots, and symptom triage rules:

```bash
npm run seed
```

### 4. Start the Application

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

The backend serves both the REST API and the `frontend/` static site on **[http://localhost:5000](http://localhost:5000)** (health check: `http://localhost:5000/api/health`).

> **Optional standalone frontend server:** If you prefer serving `frontend/` separately on port `5173`, run `npm run frontend` (or `cd frontend && npm start`). `frontend/js/config.js` automatically routes API requests to `http://localhost:5000/api`.

---

## Demo Accounts

After running `npm run seed`, you can sign in using the **1-Click Demo Buttons** on `login.html` or with these credentials:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@doctorp.com` | `Admin@123` |
| **Doctor** | `dr.sharma@doctorp.com` | `Doctor@123` |
| **Patient** | `patient@doctorp.com` | `Patient@123` |

---

## API & Testing

### Documentation

- **[REST API Reference](docs/API_DOCUMENTATION.md)** — Full endpoint specs, payloads, and status codes
- **[Postman Testing Guide](docs/POSTMAN_TESTING.md)** — Step-by-step testing instructions
- **[Postman Collection](docs/doctor_appointment.postman_collection.json)** — Importable Postman v2.1 collection
- **[System Architecture & Project Report](docs/doctor_appointment_documentation.md)** — Detailed design documentation

### Automated API Tests

With MongoDB running and seeded (`npm run seed`), run the integration test suite:

```bash
npm test
```

*(Executes `backend/tests/api.test.js` on port `5001`.)*

---

## Deployment

- **Backend (Render / Railway / Fly.io):** Set the root directory to `backend`, build command to `npm install`, start command to `node server.js`, and configure the environment variables from `backend/.env.example`.
- **Frontend (Vercel / Netlify):** Set the root directory to `frontend` and output directory to `.` (no build step required). Set `window.DOCTORP_API_URL` in `frontend/js/config.js` to your deployed backend `/api` URL if hosting frontend and backend on separate origins.

---

## License

ISC — Academic / Capstone Full-Stack Web Development Project.
