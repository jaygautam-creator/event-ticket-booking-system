# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)**, clean layered architecture (SOLID), transactional database integrity, JWT authentication with role-based access control (RBAC), and a responsive React + Tailwind CSS single-page application.

## Live Deployment

- **Frontend (Vercel)**: https://stagepass-event-booking-ivory.vercel.app
- **Backend API (Render)**: https://stagepass-api-a2sk.onrender.com/api/health
- **Demo Accounts**:
  - **Admin**: `admin@eventbook.com` / `Admin@123`
  - **User**: `user@eventbook.com` / `User@123`
  *(Note: Render's free tier may take ~30–50 seconds to wake up on the very first request after inactivity.)*

---

## Architecture & Tech Stack Rationale

| Layer | Technology | Why We Chose It |
| :--- | :--- | :--- |
| **Backend Runtime & API** | Node.js, TypeScript, Express | Unified TypeScript across the full stack reduces context switching, enforces compile-time type safety across DTOs/services, and keeps routing, middleware, and error handling clean and idiomatic. |
| **Database & ORM** | SQLite (file-based) + Prisma ORM | Uses a **real persistent relational database** (`dev.db` for runtime, isolated `test.db` for automated tests — never in-memory) with ACID `$transaction` support to prevent overbooking race conditions. Zero-config local setup for reviewers, and trivially switchable to PostgreSQL via `schema.prisma`. |
| **Validation & Security** | Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors` | Runtime schema validation with clear 400 error messages, salted password hashing, stateless Bearer JWT auth, and strict `USER` vs `ADMIN` authorization middleware. |
| **Backend Testing** | Jest + Supertest | Fast, isolated HTTP integration testing following strict **Red → Green → Refactor** TDD cycles with built-in code coverage reporting (`93.46%` statement coverage). |
| **Frontend SPA** | React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons | Meets the HTML5/CSS3/Tailwind/React stack requirement with instant HMR, strict typing, utility-first responsive design, and component unit testing via Vitest + React Testing Library. |

### Layered Backend Design (SOLID)
- **`routes/`**: Express route definitions and middleware composition (`authenticate`, `requireAdmin`, `asyncHandler`).
- **`controllers/`**: HTTP request parsing (via Zod validators) and response formatting; delegates all business logic to services.
- **`services/`**: Pure domain/business rules (`AuthService`, `EventService`, `BookingService`) with ACID Prisma transactions for booking and cancellation.
- **`validators/`**: Zod schemas for every input payload and search query.
- **`errors/` & `middleware/`**: Typed `AppError` hierarchy (`400`, `401`, `403`, `404`, `409`) handled by a single centralized `errorHandler`.

---

## Core Business Rules Enforced

1. **Unique Event Code**: No two events can share an `eventCode` (enforced on both `POST /api/events` and `PUT /api/events/:id` with a `409 Conflict` response).
2. **Strict Ticket Validation**: Ticket count must be a whole number `>= 1` and `<= seatsAvailable`. Invalid requests return `400 Bad Request` and leave `seatsAvailable` unchanged.
3. **No Past Event Bookings**: Events whose `dateTime` has already passed cannot be booked (`400 Bad Request`).
4. **Immutable Booking Record**: Every confirmed booking persists `userId`, `eventId`, `tickets`, `totalPrice` (`ticketPrice` snapshot at booking time × `tickets`), `bookedAt`, and `status` (`confirmed` or `cancelled`). Later price edits do not alter historical booking totals.
5. **Atomic Seat Accounting & Cancellation**:
   - Booking deducts seats inside a Prisma transaction with a conditional `seatsAvailable >= tickets` guard to prevent concurrent overbooking.
   - Only the user who created a booking can cancel it (`403 Forbidden` otherwise), and only before the event starts (`400 Bad Request` otherwise).
   - Cancelling marks the booking `cancelled` and atomically returns its tickets to `seatsAvailable`. Double cancellation is rejected (`400 Bad Request`).

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user (`USER` role) and receive a JWT
- `POST /api/auth/login` — Authenticate with email/password and receive a JWT
- `GET /api/auth/me` — Retrieve the currently authenticated user profile (Protected)

### Events (Protected — requires `Authorization: Bearer <token>`)
- `POST /api/events` — Create a new event (**Admin only**)
- `GET /api/events` — List all upcoming events sorted chronologically
- `GET /api/events/search` — Filter events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `PUT /api/events/:id` — Update event details (**Admin only**)
- `DELETE /api/events/:id` — Delete an event (**Admin only**)

### Bookings & Seats (Protected)
- `POST /api/events/:id/book` — Book `{ "tickets": 2 }` for an event
- `POST /api/events/:id/add-seats` — Add `{ "seats": 50 }` to an event (**Admin only**)
- `GET /api/bookings/me` — List the logged-in user's bookings
- `POST /api/bookings/:id/cancel` — Cancel a booking (booking owner only, before event start)

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** v18+ and **npm** v9+

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```
The backend API will start on `http://localhost:4000`.

### 2. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The frontend SPA will start on `http://localhost:5173` (API calls to `/api` are automatically proxied to `http://localhost:4000`).

### Demo Accounts (created by `npm run prisma:seed`)
- **Admin**: `admin@eventbook.com` / `Admin@123`
- **User**: `user@eventbook.com` / `User@123`
*(The Sign In screen also includes one-click "Fill Demo User" and "Fill Demo Admin" buttons.)*

### 3. Running Tests
```bash
# Backend integration & business-rule tests with coverage
cd backend
npm run test:coverage

# Frontend component tests
cd ../frontend
npm test
```
See [TEST_REPORT.md](./TEST_REPORT.md) for full test suite results and coverage metrics.

---

## Screenshots

### 1. Authentication (Sign In / Create Account)
![Login Screen](docs/screenshots/01-login.png)

### 2. Explore Upcoming Events & Multi-Criteria Search
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Reserve Tickets Modal (Live Price Calculation & Seat Validation)
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Pre-Event Cancellation
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Panel (Create, Edit, Delete Events & Add Seats)
![Admin Panel](docs/screenshots/05-admin-panel.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (powered by Gemini)**: Used as an AI pair-programming assistant throughout the full-stack development lifecycle.

### How I Used AI
1. **Architecture & Stack Selection**: Discussed trade-offs between Express + Prisma SQLite vs. FastAPI/PostgreSQL and chose TypeScript end-to-end with a file-based SQLite database and Prisma transactions for portability and reliability.
2. **Test-Driven Development (Red-Green-Refactor)**: Used AI to author comprehensive Supertest integration test suites first (confirming failing RED runs), implement the corresponding service/controller/route layers to reach GREEN, and then refactor shared error-handling patterns (`asyncHandler`) while preserving passing tests.
3. **Database & Concurrency Design**: Leveraged AI to design the Prisma schema indexes and atomic `$transaction` seat deduction (`updateMany` with `seatsAvailable >= tickets`) to prevent overbooking race conditions.
4. **Frontend UI & Verification**: Used AI to build the React + Tailwind CSS SPA components (dashboard, filters, booking modal, My Bookings, Admin Panel), write Vitest + React Testing Library component tests, and capture live end-to-end screenshots via Playwright.
5. **Documentation & Transparency**: Added `Co-authored-by` trailers to every AI-assisted Git commit and exported the complete, unedited session transcript in [`prompts/`](./prompts/).

### Reflection on Workflow Impact
Using an AI coding assistant significantly accelerated boilerplate setup (TypeScript config, Prisma schema, Zod validators, Tailwind layouts) while letting me stay focused on domain invariants, strict TDD discipline, edge-case coverage (e.g., historical price snapshots, double cancellation prevention, past-event guards), and clean separation of concerns. Reviewing test failures and verifying the live full-stack application end-to-end ensured every requirement from the specification was met accurately.
