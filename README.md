# IVIRRAL DRIVE — Luxury Car Rental, Missed-Call Auto-Reply & Fleet Platform

**IVIRRAL DRIVE** is a futuristic, dark-luxury car rental, instant booking, and fleet management platform built with **React 19 + TypeScript + Vite + GSAP + Framer Motion** on the frontend and **Java 21 + Spring Boot 3.4 + Gradle 8.8 + Spring Security (JWT + RBAC) + Spring Data JPA + Flyway + MySQL 8.0** on the backend.

---

## Key Highlights

### 1. Dark-Luxury Customer Website & Flagship Studio Spotlight
- Obsidian (`#070709`), charcoal (`#111216`), metallic silver (`#D8DCE3`), and molten orange (`#F96302`) palette with smoked glassmorphism and Vanilla CSS tokens.
- `Syne` display typography, `Plus Jakarta Sans` UI copy, and `JetBrains Mono` tabular pricing, specs, and booking references.
- GSAP preloader curtain, hero entrance choreography, and scroll parallax; responsive down to `390px` mobile.
- Flagship studio photography spotlight for **Mahindra Thar ROXX** (`AX7L 4WD AT`, ₹7,500/day) and **Toyota Innova Crysta** (`2.4 ZX 7-Str Executive`, ₹6,200/day), plus full photo galleries on every vehicle detail page.

### 2. Automatic Missed-Call SMS & WhatsApp Reply (with Booking Website Link)
When a customer calls the client's booking phone number and the call cannot be attended:
- The telephony/phone webhook triggers **`POST /api/webhooks/missed-call`** (plus dedicated **`/twilio`** and **`/exotel`** adapters).
- The backend immediately renders editable apology templates containing the attached **booking website URL** (`?source=missed_call`):
  - **Normal SMS:** `"Sorry, I was not able to attend your call. Please check live availability and book your vehicle online here: <bookingUrl> — IVIRRAL DRIVE"`
  - **WhatsApp:** `"Hello <Name>, sorry I was not able to attend your call. You can check live vehicle availability, pricing, and book your order directly on our website: <bookingUrl> — IVIRRAL DRIVE"`
- Protects against duplicate spam with `externalCallId` idempotency and configurable per-caller cooldown (default: `10 minutes`).
- Logs every event honestly in `missed_call_events` (`SENT`, `SKIPPED_UNCONFIGURED`, `SKIPPED_COOLDOWN`, `SKIPPED_DISABLED`, or `FAILED`) and exposes 1-click `wa.me` / `sms:` fallback links inside the Admin panel.
- When the customer opens the booking link (`?source=missed_call`), the reservation page displays a friendly welcome banner acknowledging the missed call.

### 3. Complete 10-Vehicle Fleet, Booking & Payments
- Search and filter all 10 Indian-market vehicles by category, fuel, transmission, seats, city hub, status, and live MySQL date-window availability.
- 9-step transactional booking workflow with InnoDB `PESSIMISTIC_WRITE` row locking (`SELECT ... FOR UPDATE`) preventing overlapping bookings and double reservations.
- Real server-side INR pricing + 18% GST + refundable security deposit, honest Razorpay Orders/Refunds API integration (returns `503 RAZORPAY_NOT_CONFIGURED` with ₹0 paid when keys are absent), notification dispatch audit logs, and downloadable OpenPDF tax invoices.

### 4. Admin & Fleet Manager Dashboard (`/admin`)
Protected by Spring Security RBAC (`ADMIN`, `FLEET_MANAGER`):
- Overview KPIs, monthly captured revenue chart, and **Live Integration Health** monitor.
- **Fleet Management:** Add, edit, delete (`ADMIN`), update status, and upload vehicle photos (Cloudinary CDN or local `/uploads/` fallback).
- **Missed-Call Auto-Reply Tab:** Enable/disable channels, edit Normal SMS & WhatsApp templates with live preview, update client phone & attached website URL, manually trigger/test a missed call with 1-click `wa.me` & `sms:` links, copy webhook URLs, and inspect event history.
- Booking approval/rejection workflow, maintenance schedule blocks, customer directory, payment/refund ledger, and CSV revenue reports.

---

## Architecture Overview

```text
ivirral-drive-3d/
├── backend/                     # Java 21 + Spring Boot 3.4 + Gradle 8.8 (./gradlew) + JPA + Flyway + OpenPDF
│   ├── build.gradle             # Gradle build configuration (Java 21 toolchain, bootJar)
│   ├── settings.gradle
│   ├── gradlew / gradlew.bat    # Committed Gradle 8.8 Wrapper
│   ├── src/main/java/com/ivirral/drive/
│   │   ├── controller/          # Health, Auth, Vehicle, Booking, Payment, MissedCall, Admin REST APIs
│   │   ├── model/               # JPA entities (incl. MissedCallSettings, MissedCallEvent)
│   │   ├── repository/          # Spring Data JPA repos (incl. InnoDB PESSIMISTIC_WRITE lock)
│   │   ├── security/            # Stateless JWT filter, JwtService, SecurityConfig
│   │   └── service/             # Booking, MissedCall, Notification, Payment, Storage, Invoice, Admin
│   └── src/main/resources/db/migration/
│       ├── V1__initial_schema.sql
│       ├── V2__seed_vehicles.sql
│       └── V3__missed_call_auto_reply.sql
├── database/schema.sql          # Full MySQL 8 InnoDB schema mirror
├── frontend/                    # React 19 + TypeScript + Vite + GSAP + Framer Motion
│   ├── public/images/           # Dark-studio automotive renders
│   └── src/
│       ├── components/admin/    # AdminVehicleModal, AdminMissedCallsTab
│       ├── components/common/   # Navbar, Footer (live booking phone), Preloader, VehicleCard, StatusBadge
│       └── pages/               # Home, Fleet, VehicleDetail, Booking, MyBookings, Auth, Admin
├── docker-compose.yml           # MySQL 8 + Backend + Nginx Frontend
└── .env.example                 # Complete environment variable template
```

---

## Quick Start

### Option A: Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080/api/health`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### Option B: Local Development (Gradle Wrapper)
1. **Start MySQL 8.0** (create `ivirral_drive` DB & user, or pass `$env:MYSQL_USER` / `$env:MYSQL_PASSWORD`).
2. **Backend:**
   ```bash
   cd backend
   ./gradlew bootRun   # Windows PowerShell: .\gradlew.bat bootRun
   ```
3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## Missed-Call Webhook Integration

Configure any of these endpoints to connect your client's phone or cloud IVR number:
- **Generic / Android MacroDroid / Tasker (`application/json`):** `POST /api/webhooks/missed-call`
  ```json
  {
    "callerPhone": "+919876543210",
    "callerName": "Customer Name",
    "provider": "ANDROID_FORWARDER",
    "callStatus": "missed"
  }
  ```
- **Exotel Missed-Call Passthru:** `POST /api/webhooks/missed-call/exotel` (accepts `From`/`CallFrom`, `To`/`CallTo`, `CallSid`, `DialCallStatus`/`Status`).
- **Twilio Voice StatusCallback:** `POST /api/webhooks/missed-call/twilio` (`application/x-www-form-urlencoded`: `From`, `To`, `CallSid`, `CallStatus` — only missed/no-answer/busy/failed/canceled trigger replies).

Set `MISSED_CALL_WEBHOOK_SECRET` in `.env` for production authentication via `X-Webhook-Secret` header or `?secret=` query parameter.

---

## Seeded Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@ivirraldrive.in` | `Admin@Ivirral2026` |
| **Fleet Manager** | `fleet@ivirraldrive.in` | `Fleet@Ivirral2026` |
| **Customer** | `arjun.mehta@example.in` | `Customer@2026` |

---

## Third-Party Environment Variables (`.env.example`)
- **Razorpay:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_CURRENCY=INR`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Email (SMTP):** `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`
- **WhatsApp (Meta Cloud API):** `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`
- **SMS (Twilio):** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
- **Missed-Call Auto-Reply:** `CLIENT_BOOKING_PHONE`, `APP_PUBLIC_WEBSITE_URL`, `MISSED_CALL_WEBHOOK_SECRET`

---

## Running Backend Integration Tests (Live MySQL 8)
```bash
cd backend
./gradlew test
```
Tests run against `ivirral_drive_test` on MySQL 8 and cover:
- Concurrent multi-threaded double-booking prevention (InnoDB `PESSIMISTIC_WRITE` locks) & maintenance/capacity validation.
- Honest unconfigured Razorpay (`503 RAZORPAY_NOT_CONFIGURED`) & HMAC-SHA256 verification.
- Missed-call auto-reply webhooks (JSON, Twilio `no-answer` vs `completed`, Exotel), cooldown deduplication, honest SMS/WhatsApp audit logs, and Admin RBAC.
