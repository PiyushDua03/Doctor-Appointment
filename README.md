# 🏥 DoctorP — Full-Stack Healthcare Appointment & Telehealth Platform

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20+-green?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18%20%2B%20Vite%206-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Telehealth-WebRTC-0D9488?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Architecture-MVC-purple?style=for-the-badge" />
</p>

> **A full-stack healthcare appointment booking, live clinic OPD queue, and WebRTC telehealth platform built with React, Vite, Express 5, and MongoDB following modular MVC architecture.**

🌐 **Live Deployed App:** [https://doctor-appointment-10-enoj.onrender.com](https://doctor-appointment-10-enoj.onrender.com)
- **API Health Check:** [https://doctor-appointment-10-enoj.onrender.com/api/health](https://doctor-appointment-10-enoj.onrender.com/api/health)
- **GitHub Repository:** [https://github.com/PiyushDua03/Doctor-Appointment](https://github.com/PiyushDua03/Doctor-Appointment)

---

## 📌 Project Overview

**DoctorP** connects patients, verified doctors, and clinic administrators on a unified platform. Patients can triage symptoms, browse specialists via card grid or interactive Leaflet map, lock live consultation slots, complete HMAC-SHA256 verified checkout, track clinic OPD tokens in real time, join peer-to-peer WebRTC video calls, upload PDF/image lab reports, reschedule bookings, and review completed visits.

### ✨ Key Standout Features

1. **🎥 WebRTC Telehealth Video Calls & Live Alerts:** Peer-to-peer `RTCPeerConnection` video/audio consultations with `getDisplayMedia` screen sharing, in-call clinical chat, in-call patient records inspection drawer, graceful listen-only fallback, and live incoming call Accept/Decline prompts (`IncomingCallListener`).
2. **🏥 Live Clinic OPD Token Queue Tracker:** Sequential daily OPD token assignment (`#01`, `#02`, ...) for confirmed In-Clinic visits, one-click Doctor **"Call Next Token"** controls, and a real-time Patient tracker showing current token, queue position, and estimated wait time.
3. **📄 Medical Records Vault (PDF & Scan Uploads):** Encrypted vault supporting real file uploads (`.pdf`, `.png`, `.jpg`, `.webp` up to 6 MB), JWT-authorized file streaming, and inline PDF/image preview shared across the Patient Dashboard, Doctor Records Drawer, and live Telehealth Room.
4. **🔄 One-Click Appointment Rescheduling & Notification Bell:** Reschedule upcoming appointments while keeping payment verification intact (`paid` / `pay_at_clinic`), paired with a role-aware Navbar Notification Bell for confirmations, reschedules, OPD turns, prescriptions, and refunds.
5. **🤖 Interactive Multi-Step Symptom Triage & Booking Pre-Fill:** Weighted keyword, Hinglish, and clinical synonym analysis factoring duration, 1–10 severity, and red-flag indicators—with emergency warning alerts, pre-care guidance, and one-click booking that pre-fills symptoms into the appointment form.
6. **💳 HMAC-SHA256 Verified Checkout & Refunds:** Server-verified payment order creation and signature validation supporting UPI, Card, NetBanking, and Pay at Clinic modes with automated refund handling on cancellations.
7. **🛡️ Role-Specific Portals & 1-Click Demo Login:** Distinct themed navigation and dedicated dashboards for **Patient**, **Doctor**, and **Admin**, plus interactive hospital map discovery and 1-click demo sign-in for rapid evaluation.

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend** | React 18, Vite 6, React Router v6, Lucide React Icons, Leaflet 1.9.4 (Map View CSS), Custom CSS Design System, Plus Jakarta Sans & Inter Fonts |
| **Backend** | Node.js (v18+/v20+), Express 5, REST JSON API + Local File Streaming |
| **Database** | MongoDB (Local / MongoDB Atlas), Mongoose 9 ODM |
| **Real-Time & Media** | WebRTC (`RTCPeerConnection`, STUN, `getDisplayMedia`), `BroadcastChannel` + Authenticated Signal Polling, Web Audio API |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs`, HMAC-SHA256 Payment Signing (`crypto`), Helmet HTTP headers, CORS, `express-rate-limit`, `express-validator` |

---

## 🏛️ MVC Architecture

```mermaid
flowchart TB
    Browser["Browser - React 18 & Vite 6 SPA"] -->|HTTP JSON & WebRTC Signaling| Routes["Express 5 Routers & Auth Middleware"]
    Routes --> Controllers["Controllers - Auth, Doctors, Bookings, OPD, Vault, Alerts"]
    Controllers --> Models["Mongoose 9 Models & Schemas"]
    Models --> DB[("MongoDB")]
```

---

## 📁 Repository Structure

The repository is organized into three milestone deliverables:

- **`CE1/`** — First continuous evaluation project: Vanilla HTML5, CSS3, and ES6 JavaScript UI paired with the initial Express + MongoDB REST API.
- **`CE2/`** — Complete MVC Backend Project: Modular Express 5 + Mongoose 9 REST API (`config`, `models`, `controllers`, `routes`, `middleware`, `utils`, `scripts`) with all endpoints including payments, OPD queue, medical records vault, notifications, and telehealth signaling.
- **`FE/`** — React Frontend Project: Full React 18 + Vite 6 conversion of the vanilla UI from `CE1/`, wired to the `CE2/` backend API.

```
doctorp-healthcare-booking/
├── CE1/                                   # Continuous Evaluation 1 (Vanilla HTML/CSS/JS + API)
│   ├── backend/                           # Express + Mongoose API for data storage
│   ├── frontend/                          # Vanilla HTML pages, CSS stylesheets, JS modules
│   ├── .env.example
│   └── package.json
│
├── CE2/                                   # Continuous Evaluation 2 (Complete MVC Backend)
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── Appointment.js                 # Bookings, payment fields, OPD token & reschedule state
│   │   ├── DoctorProfile.js               # Clinician metadata, verification, map coordinates
│   │   ├── MedicalRecord.js               # Vault metadata & attached PDF/scan storage refs
│   │   ├── Notification.js                # Role-based in-app notifications
│   │   ├── OpdQueue.js                    # Daily doctor-level current OPD token tracker
│   │   ├── Review.js                      # Patient ratings & reviews
│   │   ├── Slot.js                        # Slot availability & 5-minute booking holds
│   │   ├── Symptom.js                     # Clinical symptom taxonomy
│   │   └── User.js                        # Patient, doctor, and admin accounts
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── notificationController.js
│   │   ├── opdController.js
│   │   ├── patientController.js
│   │   ├── reviewController.js
│   │   └── symptomController.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── opdRoutes.js
│   │   ├── patientRoutes.js
│   │   ├── reviewRoutes.js
│   │   └── symptomRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js              # protect & protectQueryOrHeader JWT checks
│   │   ├── errorMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── validateRequest.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── notificationHelper.js
│   │   └── opdHelper.js
│   ├── scripts/
│   │   ├── ensureFrontendBuild.js         # Auto-builds FE bundle during fresh install if dist missing
│   │   └── seedDoctors.js                 # Seeds 18 doctors, symptoms, slots, reviews, demo users
│   ├── app.js                             # Express config, telehealth signaling, API mounts, SPA serving
│   ├── server.js                          # HTTP entrypoint
│   ├── .env.example
│   └── package.json
│
├── FE/                                    # React 18 + Vite 6 Frontend (Converted from CE1)
│   ├── src/
│   │   ├── components/
│   │   │   ├── doctors/
│   │   │   │   └── DoctorCard.jsx
│   │   │   ├── layout/
│   │   │   │   ├── Footer.jsx
│   │   │   │   └── Navbar.jsx             # Role-themed header + NotificationBell
│   │   │   ├── modals/
│   │   │   │   ├── DigitalPassModal.jsx
│   │   │   │   ├── MedicalRecordPreviewModal.jsx
│   │   │   │   ├── PaymentModal.jsx
│   │   │   │   ├── PrescriptionViewerModal.jsx
│   │   │   │   ├── RescheduleModal.jsx
│   │   │   │   ├── ReviewModal.jsx
│   │   │   │   └── SymptomCheckerModal.jsx
│   │   │   ├── notifications/
│   │   │   │   └── NotificationBell.jsx
│   │   │   ├── opd/
│   │   │   │   └── LiveOpdQueueCard.jsx
│   │   │   └── telehealth/
│   │   │       ├── IncomingCallListener.jsx
│   │   │       └── TelehealthRoom.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   └── RegisterPage.jsx
│   │   │   ├── dashboards/
│   │   │   │   ├── AdminDashboardPage.jsx
│   │   │   │   ├── DoctorDashboardPage.jsx
│   │   │   │   └── PatientDashboardPage.jsx
│   │   │   └── public/
│   │   │       ├── DoctorDetailsPage.jsx
│   │   │       ├── DoctorsPage.jsx
│   │   │       ├── HomePage.jsx
│   │   │       ├── MyAppointmentsPage.jsx
│   │   │       └── NotFoundPage.jsx
│   │   ├── services/
│   │   │   └── api.js                     # Unified fetch client with /api & localhost:5000 fallback
│   │   ├── styles/
│   │   │   └── index.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js                     # Proxies /api -> http://localhost:5000
│   └── package.json
│
├── package.json                           # Root scripts: start, dev, build, frontend:dev, seed, ce1:start
├── .env.example
├── .gitignore
└── README.md
```

---

## 🌐 Core REST API Endpoints

| Module | Endpoints | Access |
|---|---|---|
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Public / Protected |
| **Doctors & Slots** | `GET /api/doctors`, `GET /api/doctors/map`, `GET /api/doctors/:id`, `GET /api/doctors/:id/availability`, `POST/PATCH /api/doctors/profile`, `PUT /api/doctors/availability`, `POST /api/doctors/slots/batch-generate`, `POST /api/doctors/slots/lock` | Public / Doctor / Protected |
| **Appointments & Payments** | `POST /api/appointments/payment/create-order`, `POST /api/appointments/payment/verify`, `POST /api/appointments`, `GET /api/appointments/my`, `GET /api/appointments/:id`, `PATCH /api/appointments/:id/cancel`, `PATCH /api/appointments/:id/reschedule`, `PATCH /api/appointments/:id/status`, `GET /api/appointments` | Protected / Doctor / Admin |
| **OPD Queue** | `GET /api/opd/my-queues`, `GET /api/opd/doctor/:doctorId`, `POST /api/opd/call-next` | Protected / Doctor |
| **Patient Vault & Files** | `GET/PATCH /api/patients/profile`, `GET /api/patients/stats`, `GET/POST /api/patients/records`, `GET /api/patients/records/:id/file`, `DELETE /api/patients/records/:id`, `GET /api/patients/:patientId/records` | Protected / Doctor / Admin |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` | Protected |
| **Symptom Triage** | `POST /api/symptoms/check`, `GET /api/symptoms` | Public |
| **Reviews** | `POST /api/reviews`, `GET /api/reviews/doctor/:doctorId` | Protected / Public |
| **Telehealth Signaling** | `POST /api/telehealth/signal`, `GET /api/telehealth/signal`, `GET /api/telehealth/signal/:appointmentId`, `DELETE /api/telehealth/signal/:appointmentId` | Protected |
| **Admin** | `GET /api/admin/dashboard`, `GET/POST /api/admin/doctors`, `PATCH /api/admin/doctors/:id/approval`, `DELETE /api/admin/doctors/:id`, `GET /api/admin/patients`, `GET /api/admin/appointments` | Admin |

---

## ⚡ Local Installation & Setup

### Prerequisites
- **Node.js** (v18.0.0 or higher; v20+ recommended)
- **MongoDB** (Local Community Server at `127.0.0.1:27017` or a MongoDB Atlas connection string)

### 1. Clone the Repository
```bash
git clone https://github.com/PiyushDua03/Doctor-Appointment.git
cd doctorp-healthcare-booking
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the repository root:
```bash
cp .env.example .env
```
Example `.env` for local development:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/doctorp
JWT_SECRET=super_secret_jwt_doctor_appointment_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 3. Install Dependencies
```bash
npm install
npm install --prefix FE
```

### 4. Seed the Database
Populate 18 specialists across medical departments, AI symptom categories, sample slots, reviews, and demo accounts:
```bash
npm run seed
```

### 5. Build & Run the Application

**Option A — Single Server (CE2 Backend serving FE React Production Build):**
```bash
npm run build
npm start
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser (`GET /api/health` is available at `/api/health`).

**Option B — Full-Stack Development Mode (CE2 + FE with Hot Reload):**
Run the backend and Vite React dev server in separate terminals:
```bash
# Terminal 1: CE2 Backend API on port 5000
npm start

# Terminal 2: FE Vite React dev server on port 5173 (proxies /api -> localhost:5000)
npm run frontend:dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

**Option C — Run CE1 (Vanilla HTML/CSS/JS + Backend):**
```bash
npm run ce1:start
```
Open **[http://localhost:5000](http://localhost:5000)** to preview the vanilla HTML/CSS/JS build.

---

## 🔑 Demo Login Credentials

Use the **1-Click Demo Buttons** on the login page or sign in manually with:

| Role | Email Address | Password | Capabilities |
|---|---|---|---|
| 👑 **Admin** | `admin@doctorp.com` | `Admin@123` | Approve/reject doctors, manage platform bookings & analytics |
| 👨‍⚕️ **Doctor** | `dr.sharma@doctorp.com` | `Doctor@123` | Call OPD tokens, manage slots, launch WebRTC calls, inspect reports, issue digital Rx |
| 👤 **Patient** | `patient@doctorp.com` | `Patient@123` | Book/reschedule/cancel slots, upload PDF reports, join WebRTC calls, track OPD tokens |

---

## ☁️ Deployment Guide

### Single-Service Deployment (Render / Railway)
- **Build Command:** `npm install && npm install --prefix FE && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL`

### Split FE (Vercel / Netlify / Render Static Site) + CE2 Backend (Render)
1. **Backend (`CE2`):** Root directory `CE2` (or `.`), build `npm install`, start `npm start`, health check `/api/health`. Deployed at https://doctor-appointment-10-enoj.onrender.com.
2. **Frontend (`FE`):** Root directory `FE`, build `npm run build`, output directory `dist`, set `VITE_API_BASE_URL=https://doctor-appointment-10-enoj.onrender.com/api` (already configured as the default split-host fallback in `FE/src/services/api.js` and [render.yaml](render.yaml), with SPA routing via [FE/vercel.json](FE/vercel.json) and [FE/public/_redirects](FE/public/_redirects)).

---

## 🔮 Future Enhancements
- Persistent WebSocket signaling (`Socket.IO`) + TURN relay support for strict mobile/corporate NAT networks.
- Automated SMS, WhatsApp, and Email reminders via Twilio / SendGrid.
- Multi-member Family Profiles for booking visits on behalf of dependents.
- Client-side printable PDF export for paid invoices and digital prescriptions.

---

## 📄 License
This project is developed as an academic capstone project. Feel free to reference and build upon it!

---

## 👥 Project Team

- **Piyush Dua** — GitHub: [@PiyushDua03](https://github.com/PiyushDua03)
- **Vanshdeep Verma** — GitHub: [@vanshdeepverma](https://github.com/vanshdeepverma)
- **Vansh Mahajan** — GitHub: [@Vansh-2020](https://github.com/Vansh-2020)

*Building secure, scalable healthcare platforms with the MERN stack.* 🏥
