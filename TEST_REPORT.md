# Test Report — Event Ticket Booking System

## Summary

| Suite | Framework | Test Files | Total Tests | Passed | Failed |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend API & Business Logic** | Jest + Supertest + Prisma (SQLite `test.db`) | 3 | 30 | 30 | 0 |
| **Frontend UI Components** | Vitest + React Testing Library | 2 | 4 | 4 | 0 |
| **Total** | | **5** | **34** | **34** | **0** |

---

## Backend Test Results (`npm run test:coverage`)

### Test Suites Passed
1. **`tests/auth.test.ts`** (8 tests)
   - Registers a new user and returns a JWT token without exposing password
   - Rejects duplicate email registration (case-insensitive) with `409`
   - Rejects invalid input payload with `400`
   - Logs in an existing user and returns a valid JWT token
   - Rejects login with an incorrect password with `401`
   - Rejects login for a non-existent user with `401`
   - `GET /api/auth/me` returns currently authenticated user profile
   - `GET /api/auth/me` rejects unauthenticated requests with `401`

2. **`tests/events.test.ts`** (11 tests)
   - Rejects unauthenticated requests to `GET /api/events` with `401`
   - Rejects requests with an invalid JWT token with `401`
   - Rejects non-admin users attempting to create an event with `403`
   - Allows an admin to create a new event (`201`)
   - Rejects creating an event with a duplicate event code with `409`
   - Rejects invalid event payload with `400`
   - `GET /api/events` returns all upcoming events sorted chronologically and excludes past events
   - `GET /api/events/search` filters events by name, venue, category, date range, and price range
   - `PUT /api/events/:id` allows an admin to update an event and rejects duplicate event codes (`409`)
   - `PUT /api/events/:id` rejects non-admin update with `403` and returns `404` for unknown event
   - `DELETE /api/events/:id` allows an admin to delete an event and rejects non-admin users (`403`)

3. **`tests/bookings.test.ts`** (11 tests)
   - Books tickets, deducts seats, and records `totalPrice` snapshot and `confirmed` status (`201`)
   - Rejects non-integer (`1.5`), zero (`0`), negative (`-2`), string (`"two"`), or over-capacity ticket requests (`400`) without changing `seatsAvailable`
   - Rejects booking an event whose date and time have already passed (`400`)
   - Returns `404` when booking a non-existent event
   - `POST /api/events/:id/add-seats` allows an admin to add seats (`200`), rejects invalid counts (`400`), and rejects non-admin users (`403`)
   - `GET /api/bookings/me` returns only the logged-in user's bookings with event details
   - `POST /api/bookings/:id/cancel` cancels a confirmed booking, restores seats, and prevents double cancellation (`400`)
   - Prevents another user from cancelling someone else's booking (`403`)
   - Prevents cancelling a booking after the event has already started (`400`)
   - Returns `404` when cancelling a non-existent booking
   - Preserves historical `totalPrice` even if event `ticketPrice` is updated later

### Backend Code Coverage

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   93.46 |    59.18 |   96.61 |   93.22 |
 src               |      95 |      100 |      50 |      95 |
  app.ts           |      95 |      100 |      50 |      95 | 23
 src/config        |     100 |       50 |     100 |     100 |
  env.ts           |     100 |       50 |     100 |     100 | 6-10
 src/controllers   |   92.59 |        0 |     100 |   92.59 |
  auth.controller  |   93.33 |        0 |     100 |   93.33 | 21
  booking.ctrl     |   83.33 |        0 |     100 |   83.33 | 9,22,30
  event.controller |     100 |      100 |     100 |     100 |
 src/db            |     100 |       80 |     100 |     100 |
  prisma.ts        |     100 |       80 |     100 |     100 | 10
 src/errors        |     100 |       20 |     100 |     100 |
  AppError.ts      |     100 |       20 |     100 |     100 | 5-38
 src/middleware    |   78.04 |    46.66 |     100 |   78.04 |
  auth.middleware  |      84 |    66.66 |     100 |      84 | 16-17,31-32
  errorHandler.ts  |   68.75 |    33.33 |     100 |   68.75 | 32-46
 src/routes        |     100 |      100 |     100 |     100 |
  auth.routes.ts   |     100 |      100 |     100 |     100 |
  booking.routes   |     100 |      100 |     100 |     100 |
  event.routes.ts  |     100 |      100 |     100 |     100 |
 src/services      |   95.23 |    74.07 |     100 |   95.23 |
  auth.service.ts  |   97.05 |       75 |     100 |   97.05 | 101
  booking.service  |   93.75 |    81.81 |     100 |   93.75 | 10,42
  event.service.ts |   94.87 |    71.79 |     100 |   94.87 | 124,133
 src/utils         |     100 |      100 |     100 |     100 |
  asyncHandler.ts  |     100 |      100 |     100 |     100 |
 src/validators    |   93.33 |      100 |      80 |   93.33 |
  auth.validator   |     100 |      100 |     100 |     100 |
  booking.val      |     100 |      100 |     100 |     100 |
  event.validator  |   88.88 |      100 |      80 |   88.88 | 26
-------------------|---------|----------|---------|---------|-------------------
```

---

## Frontend Test Results (`npm test`)

1. **`src/components/__tests__/EventCard.test.tsx`** (3 tests)
   - Renders event details and enables "Book Tickets" button when seats are available
   - Disables the button and displays "Sold Out" when `seatsAvailable === 0`
   - Disables the button and displays "Event Started" when `dateTime` is in the past

2. **`src/components/__tests__/BookingModal.test.tsx`** (1 test)
   - Calculates total price live as ticket count changes, clamps to `seatsAvailable`, and submits `(eventId, tickets)` to `onConfirm`
