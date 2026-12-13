# Event Ticket Booking System

> [!NOTE]
> LIVE LINK : https://event-management-system-green-mu.vercel.app/
> ### Quick Note for Recruiters & Reviewers
> - **Admin View Credentials:** To explore the **Admin Dashboard** (create, edit, delete events, and add seats) after setup, sign in with 

**Email/Username:** `Jatin@gmail.com` 
and **Password:** `123456` (also listed in the [Admin Login Details](#admin-login-details-admin-view-access) section below).

> - **Important Setup Requirement:** Before running the project, make sure to **rename `.env.example` to `.env`** — otherwise the application will not run.


## 1. Project Description
    
The Event Ticket Booking System is a full-stack event management application for discovering upcoming events and reserving tickets. It uses Node.js, Express, MongoDB, React 19, Vite, and Tailwind CSS, with JWT-based authentication and role-based access for regular users and administrators.

Users can register and sign in, browse and search upcoming events, filter events by name, venue, category, date range, and price range, view ticket availability, book whole numbers of seats, review their bookings, and cancel eligible bookings before an event starts. Administrators can create, edit, and delete events and add seats to existing events.

The backend exposes protected REST API endpoints for authentication, event management, and bookings. It uses Mongoose models and atomic MongoDB updates to manage seat availability and booking state consistently. The project follows a strict TDD workflow with Jest and Supertest test suites running against a real MongoDB test database.

## 2. Setup Guide

### Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Community Server or MongoDB Atlas

### 1. Clone the project

```bash
git clone https://github.com/jatin241/EventManagementSystem.git
cd EventManagementSystem
```

> [!WARNING]
> ## IMPORTANT: Rename `.env.example` to `.env`
> **Before starting the backend (or deploying the frontend), you MUST rename `.env.example` to `.env` and fill in the required environment variables. The code will NOT run without a properly configured `.env` file.**

### 2. Configure MongoDB

Create a local MongoDB database or use a MongoDB Atlas connection. The backend uses separate databases for the application and Jest tests.

Create `Backend/.env` with:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ticket_system
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/ticket_system_test
JWT_SECRET=replace_with_a_strong_secret
```

For MongoDB Atlas, replace `MONGODB_URI` and `MONGODB_TEST_URI` with valid Atlas connection strings.

### 3. Install and start the backend

```bash
cd Backend
npm install
npm start
```

The API will run at `http://localhost:5000`. Verify it with `http://localhost:5000/api/health`.

### 4. Install and start the frontend

Open a second terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api` requests to the backend at `http://localhost:5000`.

For a frontend deployment, create `Frontend/.env` from `Frontend/.env.example` and set `VITE_API_URL` to the deployed backend URL:

```env
VITE_API_URL=http://localhost:5000
```

### 5. Run tests

Start MongoDB, then run the backend Jest and Supertest suites against the real test database:

```bash
cd Backend
npm test
```

### 6. Build the frontend

```bash
cd Frontend
npm run build
```

The production files will be generated in `Frontend/dist`.

---

### Admin Login Details (Admin View Access)

> [!IMPORTANT]
> ### Sign In as Admin to View the Admin Dashboard
> Once the backend and frontend are running, use the credentials below to access the **Admin View** (create, update, and delete events, and add seats):
>
> | Credential | Value |
> | :--- | :--- |
> | **Username / Email** | **`Jatin@gmail.com`** |
> | **Password** | **`123456`** |


## 3. Screenshots
Added in the `Screenshots` folder in the root directory.
   

## 4. My AI Usage

### AI Tools Used
- **Gemini** — Used for initial technical research, database selection, and architectural brainstorming.
- **Antigravity** — Used as an AI coding assistant for structured planning, project scaffolding, TDD test authoring, implementation support, and documentation.

### How I Used Them

1. **Gemini (Research & Architecture Brainstorming)**
   - Researched Test-Driven Development (TDD) workflows, how Jest and Supertest fit into a Node.js/Express backend testing pipeline, and how to validate APIs against a real database rather than mocks.
   - Evaluated database options for an event ticket booking domain (users, events, seat inventory, and booking records) and selected MongoDB.
   - Brainstormed the project constraint and workflow specification (`AGENTS.md`) to keep development structured and consistent.

2. **Antigravity (Phased Development & Strict TDD Execution)**
   - **Planning & Traceability:** Turned the initial research into a concrete `AGENTS.md` ruleset and a 4-phase development roadmap, and maintained `BUILD_LOG.md` to track every architectural decision, file change, test suite, and endpoint step by step.
   - **Project Setup & Configuration:** Assisted with scaffolding the `Backend/` and `Frontend/` directories, Express server setup (`Backend/server.js`, `Backend/src/app.js`), MongoDB connection logic (`Backend/src/config/db.js`), and Jest/Supertest configuration (`Backend/jest.config.js`).
   - **TDD Test Authoring & Verification:** Generated Jest and Supertest test suites for the authentication, event management, and booking endpoints under a strict Red → Green → Refactor workflow, with commit sequencing documented in `commit-plan.md`. I required each test batch to be run and verified locally against a real MongoDB test database before proceeding to implementation, allowing me to catch edge-case gaps or AI hallucinations early.
   - **Frontend & Documentation:** Assisted in building the React + Tailwind CSS single-page application (`Frontend/`) and refining project documentation (`README.md`).

### Reflection on Impact on Workflow
- **Higher Reliability Through TDD Guardrails:** Pairing AI code generation with a test-first workflow (`npm test` verification after each step) prevented silent logic errors and ensured every endpoint adhered to the business rules (such as atomic seat updates, unique event codes, and booking cancellation constraints).
- **Controlled Scope & Token Efficiency:** Dividing the project into four distinct phases—environment/database setup, backend APIs, frontend SPA, and final packaging/documentation—kept prompts focused, reduced context drift, and made reviews manageable.
- **Balanced Human-in-the-Loop Ownership:** AI significantly accelerated research, boilerplate creation, and test coverage drafting, while I retained control over requirements verification, test execution, debugging, and final code quality.
