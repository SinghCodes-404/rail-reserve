# How to Run the Railway Reservation System

This project has three layers that must run together:

1. **C++ Engine** — the core DSA brain (compiled binary, stays running in background via Node.js)
2. **Node.js API** — Express server that spawns the C++ engine and exposes REST endpoints
3. **React Frontend** — Vite dev server at `localhost:5173`

You need **two terminals** open. The C++ engine is managed automatically by the API — you don't run it directly.

---

## Prerequisites

| Tool | Minimum version | Check |
|------|----------------|-------|
| g++ | GCC 11+ (needs C++17) | `g++ --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| make | any | `make --version` |

---

## Step 1 — Build the C++ Engine (one-time, or after any `.cpp` change)

```bash
cd core
make
```

This compiles the engine and places the binary at `core/bin/railway`.
You should see output ending with something like:
```
g++ -std=c++17 -Wall ... -o bin/railway
```

To rebuild from scratch:
```bash
make clean && make
```

> You only need to re-run this step if you edit any `.cpp` or `.h` file inside `core/`.

---

## Step 2 — Install dependencies (one-time per machine)

**API dependencies:**
```bash
cd api
npm install
```

**Frontend dependencies:**
```bash
cd frontend
npm install
```

---

## Step 3 — Start the API server (Terminal 1)

```bash
cd api
node src/server.js
```

You should see:
```
[EngineService] Engine process initialized successfully
[Server] C++ engine is alive and responding
[Server] Current capacity: { availableBerths: 32, ... }

  Railway Reservation API running on port 3001
```

The API runs on **http://localhost:3001**.
It automatically spawns `core/bin/railway` as a child process and communicates with it via stdin/stdout JSON.

**Verify it's working:**
```bash
curl http://localhost:3001/health
```

---

## Step 4 — Start the Frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

You should see:
```
  VITE v8.x  ready in ~200ms
  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in your browser.

The Vite dev server proxies all `/api` and `/health` requests to `localhost:3001` automatically — no CORS issues.

---

## Full startup sequence (copy-paste)

```bash
# Terminal 1 — build engine (if needed) then start API
cd /path/to/railway
cd core && make && cd ..
cd api && node src/server.js

# Terminal 2 — start frontend
cd /path/to/railway/frontend
npm run dev
```

Then open: **http://localhost:5173**

---

## Environment variables (optional)

The API reads these from the environment. Defaults work for local dev — you don't need to set anything.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | API server port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `NODE_ENV` | `development` | Environment label |

To override, set before starting the API:
```bash
PORT=4000 CORS_ORIGIN=http://localhost:5173 node src/server.js
```

If you change `PORT`, also update `vite.config.js` proxy target:
```js
proxy: { '/api': 'http://localhost:4000' }
```

---

## Saved state

Bookings persist across API restarts in `bookings.dat` (root of the project).
The C++ engine loads it on startup automatically.

To start fresh (wipe all bookings):
```bash
# Option A — via API endpoint
curl -X POST http://localhost:3001/api/admin/reset

# Option B — delete the file
rm bookings.dat
# then restart the API
```

---

## Available pages

| URL | Page |
|-----|------|
| `http://localhost:5173/` | Dashboard — live stats, quick actions |
| `http://localhost:5173/book` | Book a Ticket |
| `http://localhost:5173/status` | PNR Status Tracker |
| `http://localhost:5173/chart` | Train Chart (visual coach view) |
| `http://localhost:5173/history` | Booking History |

---

## REST API reference (quick)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Engine health check |
| POST | `/api/booking/book` | Book a ticket |
| DELETE | `/api/booking/cancel/:pnr` | Cancel a ticket |
| GET | `/api/status/status/:pnr` | Get PNR status |
| GET | `/api/status/chart` | Full train chart |
| GET | `/api/status/summary` | Availability summary |
| POST | `/api/admin/reset` | Reset all bookings |

**Book a ticket example:**
```bash
curl -X POST http://localhost:3001/api/booking/book \
  -H "Content-Type: application/json" \
  -d '{"name":"Priya Sharma","age":34,"gender":"F","preference":"LOWER"}'
```

**Response codes:** `201` CONFIRMED · `202` RAC or Waitlist · `422` Fully booked · `404` PNR not found · `503` Engine down

---

## Troubleshooting

**"Engine process not found" / binary missing**
```bash
cd core && make
```

**Port 3001 already in use**
```bash
kill $(lsof -ti:3001)
```

**Port 5173 already in use**
```bash
kill $(lsof -ti:5173)
```

**Frontend shows blank page / network errors**
- Make sure the API is running on port 3001 first
- Check browser console — if you see CORS errors, the API isn't up

**CORS error in browser**
- The API only allows `http://localhost:5173` by default
- If your Vite runs on a different port, set `CORS_ORIGIN=http://localhost:YOUR_PORT` when starting the API

**Booking data seems wrong after crash**
- Delete `bookings.dat` and restart the API to get a clean state
