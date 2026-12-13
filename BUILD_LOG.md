# Event Ticket Booking System — Step-by-Step Build Log

This document tracks how the project is built step by step under **strict TDD (Red → Green → Refactor)** so you have full visibility into every design decision, file, test, and endpoint.

---

## Architecture & Tech Stack
- **Backend:** Node.js + JavaScript + Express + MongoDB
- **Testing:** Jest + Supertest against a **real MongoDB test database** (no database mocks or in-memory substitutes)
- **Frontend:** React + Tailwind CSS (HTML5 / CSS3)
- **Auth:** JWT-based authentication (`user` and `admin` roles)

---

## Core Data & API Blueprint (from Assessment PDF)

### Models
1. **User:** `name`, `email` (unique), `password` (hashed), `role` (`user` | `admin`)
2. **Event:** `eventCode` (unique), `name`, `venue`, `category` (e.g., concert, conference, sports, theatre), `dateTime`, `ticketPrice`, `seatsAvailable`
3. **Booking:** `user` (ref), `event` (ref), `tickets`, `totalPrice` (`ticketPrice * tickets` at booking time), `bookedAt`, `status` (`confirmed` | `cancelled`)

### Endpoints
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`
- **Events (Protected):** `POST /api/events` (Admin), `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id` (Admin), `DELETE /api/events/:id` (Admin)
- **Bookings (Protected):** `POST /api/events/:id/book`, `POST /api/events/:id/add-seats` (Admin), `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`

---

## Step-by-Step Progress

### Step 0 — Planning & Environment Check *(Completed)*
- Reviewed `Event Ticket Booking System Incubyte Assessment.pdf` and `AGENTS.md`.
- Verified Node.js `v26.15.0` and MongoDB Community Server setup.

### Step 1 — Backend & Real MongoDB Test Setup *(Completed — Red → Green)*
- Created root `.gitignore` (excludes `node_modules/`, `.env`, coverage, logs).
- Initialized `Backend/package.json` with `express`, `mongoose`, `dotenv`, `cors`, `jest`, and `supertest`.
- Added `Backend/.env.example` and local `Backend/.env` (`MONGODB_URI` and `MONGODB_TEST_URI`).
- Configured `Backend/jest.config.js` (`node` environment, `15000ms` timeout, `--runInBand` in test script).
- **Red (Test First):** Created `Backend/tests/health.test.js` asserting a real MongoDB test DB connection (`MONGODB_TEST_URI`) and `GET /api/health` returning `200` with `{ status: 'ok', database: 'connected' }`.
- **Green (Implementation):**
  - Added `Backend/src/config/db.js` (`connectDB` helper for MongoDB).
  - Added `Backend/src/app.js` (Express app with `cors`, `express.json`, and `GET /api/health` reporting live Mongoose connection status).
  - Added `Backend/server.js` (loads `.env`, connects to `MONGODB_URI`, and starts the HTTP server).

### Step 2 — Phase 2 (Auth, Events, Bookings) *(Completed — Red → Green)*
- **Red (Test Batch):** Created full Jest + Supertest test suite against real MongoDB (`MONGODB_TEST_URI`):
  - `Backend/tests/auth.register.test.js`: `POST /api/auth/register` (hashing, default `'user'` role, duplicate `409`, validation `400`).
  - `Backend/tests/auth.login.test.js`: `POST /api/auth/login` & JWT middleware protection (`401`).
  - `Backend/tests/events.create.test.js`: `POST /api/events` (admin-only `403`, unique `eventCode` `409`, validation `400`).
  - `Backend/tests/events.read.test.js`: `GET /api/events` (upcoming only) & `GET /api/events/search` (name, venue, category, date range, price range).
  - `Backend/tests/events.manage.test.js`: `PUT /api/events/:id` & `DELETE /api/events/:id` (admin-only, unique `eventCode`, `404`).
  - `Backend/tests/bookings.create.test.js`: `POST /api/events/:id/add-seats` & `POST /api/events/:id/book` (seat decrement, `totalPrice` snapshot, whole-number & capacity checks, past-event rejection).
  - `Backend/tests/bookings.manage.test.js`: `GET /api/bookings/me` & `POST /api/bookings/:id/cancel` (creator-only `403`, pre-start cutoff, single cancel, seat restoration).
- **Green (Implementation):**
  - Installed `bcryptjs` and `jsonwebtoken`.
  - Added Mongoose models: `User.js`, `Event.js`, and `Booking.js` with clean DTO methods.
  - Added `src/utils/validators.js` for shared validation and regex escaping.
  - Added `src/middleware/authMiddleware.js` (`authenticate` JWT verification + `requireAdmin` guard).
  - Added `authController.js` & `authRoutes.js` (`/api/auth/register`, `/api/auth/login`).
  - Added `eventController.js` & `eventRoutes.js` (`/api/events`, `/search`, `/:id`, `/:id/add-seats`, `/:id/book`).
  - Added `bookingController.js` & `bookingRoutes.js` (`/api/bookings/me`, `/:id/cancel`) using atomic conditional MongoDB updates (`findOneAndUpdate`) for seat decrement and cancellation.
  - Wired all routes and JSON error handler in `src/app.js`.
  - Verified all `8` test suites (`28/28` tests) pass against real local MongoDB.

### Step 3 — Frontend SPA (`Frontend/` — React + Vite + Tailwind CSS) *(Completed)*
- Initialized React 19 + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) with `lucide-react` icons and `/api` proxy to `http://localhost:5000` (plus `VITE_API_URL` support for deployment).
- Added `src/api/client.js` and `src/context/AuthContext.jsx` for JWT persistence and API calls.
- Built `AuthPage.jsx` (Sign In & Register forms), `Navbar.jsx` (role-aware navigation), `EventFilters.jsx` (search by name, venue, category, date range, price range), `EventCard.jsx` (ticket stepper + Book button disabled when sold out or started), `MyBookingsPage.jsx` (booking list + conditional Cancel button), and `AdminPanel.jsx` (create/edit/delete events & add seats).
- Verified production compilation via `npm run build` (`vite build`).

### Step 4 — Admin Registration Option & Phase 4 Packaging *(In Progress — Red)*
- **Red (Test First):** Updated `Backend/tests/auth.register.test.js` to require `POST /api/auth/register` to accept `role: 'admin'` (defaulting to `'user'` when omitted) and reject unsupported role values with `400`.
- Updated `commit-plan.md` with the RED test commit.

---

### Upcoming Steps (Updated as Each Feature Is Built)
- **Step 1:** Backend & Jest/Supertest + real MongoDB test DB setup
- **Step 2:** `POST /api/auth/register` (Red → Green → Refactor)
- **Step 3:** `POST /api/auth/login` + Auth & Admin middleware
- **Step 4:** `POST /api/events` (Admin only + unique `eventCode`)
- **Step 5:** `GET /api/events` (upcoming events only)
- **Step 6:** `GET /api/events/search` (name, venue, category, date range, price range)
- **Step 7:** `PUT /api/events/:id` & `DELETE /api/events/:id` (Admin only)
- **Step 8:** `POST /api/events/:id/add-seats` (Admin only)
- **Step 9:** `POST /api/events/:id/book` (whole-number validation, seat decrement, no past events, booking snapshot)
- **Step 10:** `GET /api/bookings/me`
- **Step 11:** `POST /api/bookings/:id/cancel` (owner only, before event start, single cancel, seat restore)
- **Step 12+:** React + Tailwind CSS Frontend SPA
