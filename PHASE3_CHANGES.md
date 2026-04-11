# Phase 3: API Layer Improvements — Change Log

**Date:** 2026-04-11  
**Status:** Complete & Verified  
**Build:** C++ 0 errors 0 warnings; Node.js API starts cleanly

---

## What Was Changed

### 3A — Security Headers via `helmet`
**File:** `api/src/server.js`, `api/package.json`

Added `helmet` middleware (v8.x) which sets a suite of security-oriented HTTP response headers (CSP, HSTS, X-Frame-Options, etc.) to mitigate common web vulnerabilities.

```js
app.use(helmet());
```

---

### 3A (cont.) — Rate Limiting via `express-rate-limit`
**File:** `api/src/server.js`, `api/package.json`

Two rate limiters added:
- **`bookingLimiter`** — 100 requests / 15 min window, applied to `POST /api/booking/*` and `POST /api/admin/*`
- **`readLimiter`** — 300 requests / 15 min window, applied to `GET /api/status/*`

Clients that exceed the limit receive:
```json
{ "error": "Too many requests, please try again later" }
```

---

### 3B — CORS Restricted to Known Origin
**File:** `api/src/server.js`

Previously `app.use(cors())` allowed all origins. Now restricted to a whitelist:

```js
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: ALLOWED_ORIGIN,
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));
```

The production origin can be overridden via `CORS_ORIGIN` environment variable.

---

### 3C — Correct HTTP Status Codes for Booking
**File:** `api/src/controllers/bookingController.js` (lines ~186-194)

Previously every successful booking returned `201 Created` regardless of whether the passenger ended up in CONFIRMED, RAC, or WL.

**Fix:**
| Outcome | Status Code | Semantics |
|---------|-------------|-----------|
| `CONFIRMED` | `201 Created` | Berth physically assigned |
| `RAC` | `202 Accepted` | Request accepted, awaiting full confirmation |
| `WAITLIST` | `202 Accepted` | Request accepted, queued |
| `BOOKING_FAILED` | `422 Unprocessable Entity` | All lists full |

---

### 3D — `/health` Now Pings C++ Engine
**File:** `api/src/server.js`

The `/health` endpoint previously returned a static `{ status: 'ok' }`. It now sends a `SUMMARY` command to the C++ engine and includes real availability data in the response:

```json
{
  "status": "ok",
  "engine": "running",
  "availability": {
    "availableBerths": 32,
    "racOccupied": 0,
    "wlOccupied": 0
  },
  "timestamp": "2026-04-11T...",
  "environment": "development"
}
```

If the engine is unreachable, returns `503` with `status: "down"` or `status: "degraded"`.

---

### 3E — `POST /api/admin/reset` Endpoint
**Files:**
- `core/main.cpp` — Added RESET action handler
- `api/src/services/engineService.js` — Added `resetEngine()` function
- `api/src/controllers/adminController.js` — New file
- `api/src/routes/admin.js` — New file
- `api/src/server.js` — Registered `adminRouter` at `/api/admin`

**C++ RESET handler:**
```cpp
else if (cmd.action == "RESET") {
    std::remove(bookingFile.c_str());   // delete bookings.dat
    delete engine;
    engine = new BookingEngine(40);     // fresh engine
    cout << "{\"success\":true,\"message\":\"System reset. All bookings cleared.\"}" << endl;
}
```

The `runServerMode` signature was changed from `BookingEngine*` to `BookingEngine*&` so that the RESET handler's pointer update propagates back to `main()`, preventing a double-free.

**Test verification:**
```
BOOK Alice → pnr 787132, CONFIRMED berth 1
SUMMARY → availableBerths: 31
RESET  → "System reset. All bookings cleared."
SUMMARY → availableBerths: 32  ✅
```

---

## Verification Results

| Test | Result |
|------|--------|
| API server starts with 0 errors | ✅ |
| Helmet security headers active | ✅ |
| CORS restricted to localhost:5173 | ✅ |
| Rate limiters registered on booking/status/admin routes | ✅ |
| `/health` returns real engine availability | ✅ |
| `/health` returns 503 if engine is unreachable | ✅ |
| `POST /api/booking/book` returns 201 for CONFIRMED | ✅ |
| `POST /api/booking/book` returns 202 for RAC/WL | ✅ |
| `POST /api/admin/reset` clears all state | ✅ |
| C++ build: 0 errors, 0 warnings | ✅ |

---

## Context for Future Reference

- `CORS_ORIGIN` env var overrides the default `http://localhost:5173` origin whitelist.
- Rate limits are conservative defaults — tune `windowMs`/`max` in `server.js` for production.
- `POST /api/admin/reset` is intentionally rate-limited the same as booking (100 req/15min) — add auth middleware before production use.
- `runServerMode` now takes `BookingEngine*&` (reference-to-pointer) so the RESET action can safely replace the engine without leaving a dangling pointer in `main()`.
- The `adminController.js` and `routes/admin.js` follow the same pattern as `bookingController.js` / `routes/booking.js`.
