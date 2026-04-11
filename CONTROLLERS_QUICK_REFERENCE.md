# Controllers Quick Reference

## 📋 Controller Functions Summary

### BookingController (320 lines)

```javascript
const { bookTicket, cancelTicket } = require('../controllers/bookingController');

// POST /api/book
bookTicket(req, res)
├─ Body: { name, age, gender, preference }
├─ Validation: name(2-50), age(1-120), gender(M|F), preference(LOWER|MIDDLE|UPPER)
├─ Success: 201 { success, pnr, status, berthNumber? }
├─ Validation Error: 400 { error, field }
└─ Engine Error: 503 { error, reason }

// POST /api/cancel/:pnr
cancelTicket(req, res)
├─ Params: pnr (6 digits)
├─ Validation: PNR format
├─ Success: 200 { success, message, pnr, promotions[] }
├─ Not Found: 404 { error, pnr }
└─ Engine Error: 503 { error, reason }
```

### StatusController (280 lines)

```javascript
const { getPNRStatus, getChart, getSummary } = require('../controllers/statusController');

// GET /api/status/:pnr
getPNRStatus(req, res)
├─ Params: pnr (6 digits)
├─ Success: 200 { success, passenger, queriedAt }
├─ Not Found: 404 { error, pnr }
└─ Engine Error: 503 { error, reason }

// GET /api/chart
getChart(req, res)
├─ Params: none
├─ Success: 200 { success, confirmed[], rac[], waitlist[], generatedAt, stats }
└─ Engine Error: 503 { error, reason }

// GET /api/summary
getSummary(req, res)
├─ Params: none
├─ Success: 200 { success, availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, occupancyRate, timestamp }
└─ Engine Error: 503 { error, reason }
```

---

## 🔍 Validation Rules

### Name
```
✓ Required
✓ String
✓ 2-50 characters (after trim)
```

### Age
```
✓ Required
✓ Integer (no decimals)
✓ 1-120
```

### Gender
```
✓ Required
✓ "M" or "F" (case-insensitive → uppercase)
```

### Preference
```
✓ Required
✓ "LOWER", "MIDDLE", or "UPPER" (case-insensitive → uppercase)
```

### PNR
```
✓ Required
✓ Exactly 6 digits
✓ Regex: /^\d{6}$/
```

---

## 🚀 Usage Examples

### Book a Ticket

```bash
curl -X POST http://localhost:3000/api/book \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Johnson",
    "age": 28,
    "gender": "F",
    "preference": "LOWER"
  }'

# Success (201):
# { "success": true, "pnr": "123456", "status": "CONFIRMED", "berthNumber": 5 }

# Validation Error (400):
# { "error": "Age must be between 1 and 120", "field": "age" }
```

### Cancel a Ticket

```bash
curl -X POST http://localhost:3000/api/cancel/123456

# Success (200):
# {
#   "success": true,
#   "message": "Ticket cancelled",
#   "pnr": "123456",
#   "promotions": [...]
# }

# Not Found (404):
# { "error": "PNR not found", "pnr": "123456" }
```

### Get PNR Status

```bash
curl http://localhost:3000/api/status/123456

# Success (200):
# {
#   "success": true,
#   "passenger": { "pnr", "name", "age", "gender", "status", ... },
#   "queriedAt": "2026-04-05T10:30:45.123Z"
# }

# Not Found (404):
# { "error": "PNR not found", "pnr": "123456" }
```

### Get Train Chart

```bash
curl http://localhost:3000/api/chart

# Success (200):
# {
#   "success": true,
#   "confirmed": [...],
#   "rac": [...],
#   "waitlist": [...],
#   "generatedAt": "2026-04-05T10:30:45.123Z",
#   "stats": { "confirmedCount": 5, "racCount": 3, "waitlistCount": 2, "totalBookings": 10 }
# }
```

### Get Availability Summary

```bash
curl http://localhost:3000/api/summary

# Success (200):
# {
#   "success": true,
#   "availableBerths": 35,
#   "racOccupied": 8,
#   "racTotal": 18,
#   "wlOccupied": 3,
#   "wlTotal": 10,
#   "totalCapacity": 40,
#   "occupancyRate": {
#     "berths": { "occupied": 5, "available": 35, "total": 40, "percentUsed": 12 },
#     "rac": { "occupied": 8, "available": 10, "total": 18 },
#     "waitlist": { "occupied": 3, "available": 7, "total": 10 }
#   },
#   "timestamp": "2026-04-05T10:30:45.123Z"
# }
```

---

## 🛡️ Error Handling

### HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 201 | Created | Ticket booked |
| 200 | OK | Status/chart/summary retrieved |
| 400 | Bad Request | Validation error |
| 404 | Not Found | PNR doesn't exist |
| 503 | Unavailable | Engine down/timeout |

### Error Response Format

```json
{
  "error": "User-facing message",
  "field": "name",          // For validation errors
  "reason": "Request timeout"  // For engine errors
}
```

---

## 📝 File Locations

```
api/src/controllers/
├── bookingController.js    ✅ 320 lines
└── statusController.js     ✅ 280 lines
```

---

## 🔗 Dependencies

```javascript
// bookingController.js
const engineService = require('../services/engineService');

// statusController.js
const engineService = require('../services/engineService');
```

---

## ✅ Validation Flow

```
Request received
    ↓
Extract params/body
    ↓
Validate each field
    ↓
Any invalid? → Return 400
    ↓
All valid
    ↓
Call engineService
    ↓
Engine error? → Return 503
    ↓
Success
    ↓
Return 200/201
```

---

## 📊 Response Examples by Status

### 201 Created (Booking Success)
```json
{
  "success": true,
  "pnr": "768769",
  "status": "CONFIRMED",
  "berthNumber": 5,
  "berthType": "LOWER"
}
```

### 200 OK (Cancellation Success)
```json
{
  "success": true,
  "message": "Ticket cancelled successfully",
  "pnr": "123456",
  "promotions": [
    {
      "from": "WAITLIST",
      "to": "RAC",
      "pnr": "234567"
    }
  ]
}
```

### 200 OK (Status Retrieved)
```json
{
  "success": true,
  "passenger": {
    "pnr": "123456",
    "name": "Alice",
    "age": 28,
    "gender": "F",
    "status": "CONFIRMED",
    "berthNumber": 5
  },
  "queriedAt": "2026-04-05T10:30:45.123Z"
}
```

### 400 Bad Request (Validation Error)
```json
{
  "error": "Age must be between 1 and 120",
  "field": "age"
}
```

### 404 Not Found (PNR Missing)
```json
{
  "error": "PNR not found",
  "pnr": "999999"
}
```

### 503 Service Unavailable (Engine Error)
```json
{
  "error": "Booking engine unavailable",
  "reason": "Request timeout"
}
```

---

## 🧪 Quick Test Script

```bash
#!/bin/bash

# Test 1: Valid booking
echo "Test 1: Valid booking"
curl -X POST http://localhost:3000/api/book \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","age":28,"gender":"F","preference":"LOWER"}'

# Test 2: Invalid age
echo -e "\nTest 2: Invalid age"
curl -X POST http://localhost:3000/api/book \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","age":150,"gender":"M","preference":"UPPER"}'

# Test 3: Get summary
echo -e "\nTest 3: Get summary"
curl http://localhost:3000/api/summary

# Test 4: Get chart
echo -e "\nTest 4: Get chart"
curl http://localhost:3000/api/chart
```

---

## 🎯 Integration Points

### With Routes
```javascript
const bookingController = require('./controllers/bookingController');
const statusController = require('./controllers/statusController');

router.post('/book', bookingController.bookTicket);
router.post('/cancel/:pnr', bookingController.cancelTicket);
router.get('/status/:pnr', statusController.getPNRStatus);
router.get('/chart', statusController.getChart);
router.get('/summary', statusController.getSummary);
```

### With EngineService
```javascript
// Inside controllers, calls like:
const result = await engineService.bookTicket({...});
// engineService handles all C++ communication
```

---

## 📈 Project Status

```
✅ Phase 1: C++ DSA (3,312 lines)
✅ Phase 2a: C++ --server (300+ lines)
✅ Phase 2b: 
   ├─ EngineService (485 lines)
   └─ Controllers (600 lines) ← YOU ARE HERE
   ├─ Routes (⏳ Next)
   ├─ Middleware (⏳ Next)
   └─ Server (⏳ Next)
```

---

**Status**: ✅ Complete and Verified
