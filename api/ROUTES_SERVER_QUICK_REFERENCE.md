# Express Server & Routes - Quick Reference

## File Locations

```
api/src/routes/booking.js         - Booking endpoints
api/src/routes/status.js          - Status endpoints
api/src/middleware/errorHandler.js - Error handling
api/src/middleware/requestLogger.js - Request logging
api/src/server.js                 - Main server
api/.env.example                  - Configuration template
```

---

## Startup

```bash
# Setup
cp api/.env.example api/.env

# Compile C++
cd core && make release

# Install dependencies
cd api && npm install

# Run server
npm start

# Output: 🚀 Railway Reservation API running on port 3001
```

---

## API Endpoints (Quick Reference)

### POST /api/booking/book
Book a new ticket
```bash
curl -X POST http://localhost:3001/api/booking/book \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "age": 28,
    "gender": "M",
    "preference": "LOWER"
  }'

# 201: { success, pnr, status, berthNumber }
# 400: { error, field }
# 503: { error, reason }
```

### DELETE /api/booking/cancel/:pnr
Cancel a booking
```bash
curl -X DELETE http://localhost:3001/api/booking/cancel/123456

# 200: { success, message, promotions }
# 404: { error: "PNR not found" }
# 503: { error, reason }
```

### GET /api/status/status/:pnr
Get passenger status
```bash
curl http://localhost:3001/api/status/status/123456

# 200: { success, passenger, queriedAt }
# 404: { error: "PNR not found" }
```

### GET /api/status/chart
Get full train chart
```bash
curl http://localhost:3001/api/status/chart

# 200: { confirmed, rac, waitlist, stats, generatedAt }
```

### GET /api/status/summary
Get availability summary
```bash
curl http://localhost:3001/api/status/summary

# 200: { availableBerths, occupancyRate, timestamp }
```

### GET /health
Health check
```bash
curl http://localhost:3001/health

# 200: { status: "ok", engine: "running", timestamp }
```

---

## File Contents Summary

### booking.js (45 lines)
- Imports: express, bookingController
- Routes: POST /book, DELETE /cancel/:pnr
- Comments: JSDoc, examples

### status.js (56 lines)
- Imports: express, statusController
- Routes: GET /status/:pnr, GET /chart, GET /summary
- Comments: JSDoc, examples

### errorHandler.js (58 lines)
- Middleware: (err, req, res, next) → {}
- Detects: err.status || 500
- Logs: console.error + stack (dev only)
- Response: { error, status, timestamp, stack? }

### requestLogger.js (25 lines)
- Imports: morgan
- Format: 'dev' (dev) | 'combined' (prod)
- Exports: morgan middleware

### server.js (180 lines)
- Loads: dotenv, PORT, NODE_ENV
- Middleware: cors, json, requestLogger
- Routes: booking, status
- Special: /health endpoint
- Startup: Engine verification
- Shutdown: SIGTERM, SIGINT handlers

---

## Error Responses

### 400 Bad Request (Validation Error)
```json
{
  "error": "Name must be 2-50 characters",
  "field": "name"
}
```

### 404 Not Found
```json
{
  "error": "PNR not found"
}
```

### 503 Service Unavailable
```json
{
  "error": "Booking engine unavailable",
  "reason": "Timeout"
}
```

### 500 Internal Server Error
```json
{
  "error": "error message",
  "status": 500,
  "timestamp": "2026-04-05T10:30:00.000Z",
  "stack": "... (development only)"
}
```

---

## HTTP Status Codes

- **200** - OK (query successful)
- **201** - Created (booking successful)
- **400** - Bad Request (validation error)
- **404** - Not Found (PNR not found)
- **500** - Internal Server Error (unexpected error)
- **503** - Service Unavailable (engine down/timeout)

---

## Middleware Pipeline

```
Request
  ↓
CORS (if development)
  ↓
JSON Parser
  ↓
Request Logger (Morgan)
  ↓
Routes
  ↓
Controllers
  ↓
Services/Engine
  ↓
Response
  ↓
Error Handler (if error)
  ↓
Client
```

---

## Environment Variables

```bash
# .env file
PORT=3001
NODE_ENV=development
CPP_BINARY_PATH=../core/bin/railway
```

---

## Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Port already in use | Another process on 3001 | Change PORT in .env |
| Engine not responding | C++ not compiled | Run `cd core && make release` |
| Module not found | Dependencies missing | Run `npm install` in api/ |
| 404 routes | Routes not mounted | Check server.js app.use() |
| CORS errors | Browser restriction | Enable CORS (default in dev) |

---

## Testing

```bash
# All syntax valid?
node -c src/routes/booking.js
node -c src/routes/status.js
node -c src/middleware/errorHandler.js
node -c src/middleware/requestLogger.js
node -c src/server.js

# Server starts?
npm start

# Endpoints respond?
curl http://localhost:3001/health
```

---

## File Line Counts

| File | Lines | Status |
|------|-------|--------|
| booking.js | 45 | ✅ |
| status.js | 56 | ✅ |
| errorHandler.js | 58 | ✅ |
| requestLogger.js | 25 | ✅ |
| server.js | 180 | ✅ |
| **Total** | **364** | **✅** |

---

## Integration Checklist

- ✅ Routes created
- ✅ Middleware created
- ✅ Server created
- ✅ Syntax verified
- ✅ Controllers integrated
- ✅ Services integrated
- ✅ Environment template created
- ✅ Health check endpoint
- ✅ Error handling
- ✅ Request logging

**Ready for testing!** 🚀

