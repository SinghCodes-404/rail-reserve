# Phase 3 API Layer & Hooks Implementation - Complete ✅

## Implementation Summary

All API layer functions and custom React hooks have been fully implemented with extensive inline comments for learning purposes.

---

## 📁 Files Implemented

### 1. `src/api/client.js` - Axios Instance (67 lines)

**What it does:**
- Creates a configured axios instance for all API calls
- Sets up request/response interceptors for consistent behavior
- Development logging for debugging

**Key Features:**
- **Base URL**: `/api` (Vite proxy forwards to `http://localhost:3001`)
- **Timeout**: 10 seconds
- **Request Interceptor**: Logs method + URL in development
- **Response Interceptor**: 
  - Success: Returns only `response.data` (simplifies caller code)
  - Error: Extracts clean error message, preserves original error info

**Usage:**
```javascript
import client from './api/client';
const response = await client.get('/status/summary');
// Returns data directly (not wrapped in axios response)
```

---

### 2. `src/api/bookingApi.js` - Booking Endpoints (37 lines)

**Functions Implemented:**

#### `bookTicket(bookingData)`
```javascript
POST /booking/book
Input:  { name, age, gender, preference }
Output: { pnr, status, berthNumber?, berthType?, racSlot?, wlPosition? }
```

#### `cancelTicket(pnr)`
```javascript
DELETE /booking/cancel/:pnr
Input:  pnr (6-digit string)
Output: { message, promotions }
```

**Features:**
- Error logging with emoji indicators
- Try/catch error handling
- JSDoc comments explaining parameters and return types

**Usage:**
```javascript
import { bookTicket, cancelTicket } from './api/bookingApi';

// Book a ticket
const result = await bookTicket({
  name: 'John Doe',
  age: 28,
  gender: 'M',
  preference: 'LOWER'
});
console.log(result.pnr); // "123456"

// Cancel a ticket
await cancelTicket('123456');
```

---

### 3. `src/api/statusApi.js` - Status Endpoints (51 lines)

**Functions Implemented:**

#### `getSummary()`
```javascript
GET /status/summary
Output: { availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, totalCapacity }
```
Used by: Navbar live counter, availability displays

#### `getPNRStatus(pnr)`
```javascript
GET /status/status/:pnr
Input:  pnr (6-digit string)
Output: { passenger: { name, age, gender, status, berthNumber?, ... } }
```

#### `getChart()`
```javascript
GET /status/chart
Output: { confirmed: [...], rac: [...], waitlist: [...], generatedAt }
```
Shows all confirmed berths, RAC seats, and waitlist positions

**Features:**
- Comprehensive JSDoc comments
- Consistent error logging
- Clear use case documentation

**Usage:**
```javascript
import { getSummary, getPNRStatus, getChart } from './api/statusApi';

// Get live availability
const summary = await getSummary();
console.log(summary.availableBerths); // e.g., 15

// Get specific passenger
const status = await getPNRStatus('234567');
console.log(status.passenger.name);

// Get full train chart
const chart = await getChart();
console.log(chart.confirmed.length); // 40
```

---

### 4. `src/hooks/useAvailability.js` - Live Availability Hook (75 lines)

**What it does:**
- Polls `/api/status/summary` every 10 seconds
- Provides live availability data with loading/error states
- Allows manual refresh via `refetch()`

**State Management:**
```javascript
const { data, loading, error, refetch } = useAvailability();
```

**data object:**
```javascript
{
  availableBerths: 0-40,
  racOccupied: 0-18,
  racTotal: 18,
  wlOccupied: 0-10,
  wlTotal: 10,
  totalCapacity: 68
}
```

**Key Features:**
- **Initial Load**: Fetches immediately on mount
- **Polling**: Sets up 10-second interval
- **Cleanup**: Returns cleanup function that clears interval (prevents memory leaks!)
- **Manual Refresh**: `refetch()` can be called by user
- **Error Handling**: Catches and displays errors gracefully
- **Loading State**: `loading` boolean tracks fetch status

**Heavily Commented:**
- Line-by-line explanations
- Explains WHY cleanup function is critical
- Clarifies setInterval timing (10000ms = 10 seconds)

**Usage:**
```javascript
import { useAvailability } from './hooks/useAvailability';

function Navbar() {
  const { data, loading, error, refetch } = useAvailability();
  
  return (
    <div>
      Available Berths: {data.availableBerths}
      {loading && <p>Updating...</p>}
      {error && <p>Error: {error}</p>}
      <button onClick={refetch}>Refresh Now</button>
    </div>
  );
}
```

---

### 5. `src/hooks/useBookingHistory.js` - localStorage Hook (118 lines)

**What it does:**
- Manages booking history persistence via browser localStorage
- Provides CRUD operations: add, remove, clear
- Survives page refreshes and browser restarts

**Storage Key:** `'railway_booking_history'`

**State Management:**
```javascript
const { history, addBooking, removeBooking, clearHistory } = useBookingHistory();
```

**Key Features:**

#### `addBooking(bookingData)`
- Adds new booking with automatic timestamp
- Prepends to array (newest first)
- Persists to localStorage

#### `removeBooking(pnr)`
- Filters out booking by PNR
- Updates state and localStorage

#### `clearHistory()`
- Wipes all bookings
- Removes localStorage key entirely

**Error Handling:**
- Wraps localStorage operations in try/catch
- Handles corrupted data, full storage, disabled storage
- Continues gracefully if errors occur

**Booking Object Structure:**
```javascript
{
  pnr: "123456",
  name: "John Doe",
  age: 28,
  gender: "M",
  preference: "LOWER",
  status: "CONFIRMED",
  berthNumber: 5,
  berthType: "LOWER",
  bookedAt: "2026-04-05T10:30:00Z"
}
```

**Usage:**
```javascript
import { useBookingHistory } from './hooks/useBookingHistory';

function BookingHistoryPage() {
  const { history, addBooking, removeBooking, clearHistory } = useBookingHistory();
  
  // After booking
  addBooking({
    pnr: '234567',
    name: 'Jane Smith',
    age: 25,
    gender: 'F',
    preference: 'MIDDLE',
    status: 'CONFIRMED',
    berthNumber: 15,
    berthType: 'MIDDLE'
  });
  
  // Display history
  return (
    <div>
      {history.map(booking => (
        <div key={booking.pnr}>
          {booking.pnr} - {booking.name} - {booking.status}
          <button onClick={() => removeBooking(booking.pnr)}>Remove</button>
        </div>
      ))}
      <button onClick={clearHistory}>Clear All</button>
    </div>
  );
}
```

---

### 6. `src/utils/formatters.js` - Utility Functions (81 lines)

**4 Pure Helper Functions:**

#### 1. `formatBerthInfo(passenger)`
Formats berth assignment based on status:
- CONFIRMED: `"Berth 5 (Lower)"`
- RAC: `"RAC Slot 3"`
- WAITLIST: `"WL Position 2"`
- Fallback: `"No berth assigned"`

#### 2. `formatGender(gender)`
Converts code to readable name:
- `"M"` → `"Male"`
- `"F"` → `"Female"`

#### 3. `formatStatus(status)`
Formats booking status:
- `"CONFIRMED"` → `"Confirmed"`
- `"RAC"` → `"RAC"`
- `"WAITLIST"` → `"Waiting List"`

#### 4. `getStatusColor(status)`
Returns Tailwind CSS classes for status badge styling:
- CONFIRMED: `"bg-green-100 text-green-800"` (green)
- RAC: `"bg-yellow-100 text-yellow-800"` (yellow)
- WAITLIST: `"bg-red-100 text-red-800"` (red)

**Usage:**
```javascript
import {
  formatBerthInfo,
  formatGender,
  formatStatus,
  getStatusColor
} from './utils/formatters';

// Display passenger info
const passenger = {
  status: 'CONFIRMED',
  name: 'John',
  gender: 'M',
  berthNumber: 5,
  berthType: 'LOWER'
};

console.log(formatBerthInfo(passenger));  // "Berth 5 (Lower)"
console.log(formatGender(passenger.gender)); // "Male"
console.log(formatStatus(passenger.status)); // "Confirmed"
console.log(getStatusColor(passenger.status)); // "bg-green-100 text-green-800"
```

---

## 🔗 API Endpoint Summary

| Method | Endpoint | Purpose | Function |
|--------|----------|---------|----------|
| POST | `/booking/book` | Book ticket | `bookTicket()` |
| DELETE | `/booking/cancel/:pnr` | Cancel ticket | `cancelTicket()` |
| GET | `/status/summary` | Availability | `getSummary()` |
| GET | `/status/status/:pnr` | PNR status | `getPNRStatus()` |
| GET | `/status/chart` | Train chart | `getChart()` |

---

## 📊 Implementation Statistics

| File | Lines | Functions | Purpose |
|------|-------|-----------|---------|
| client.js | 67 | - | Axios instance + interceptors |
| bookingApi.js | 37 | 2 | Booking endpoints |
| statusApi.js | 51 | 3 | Status endpoints |
| useAvailability.js | 75 | 1 hook | Live polling |
| useBookingHistory.js | 118 | 1 hook | localStorage CRUD |
| formatters.js | 81 | 4 | Utility functions |
| **TOTAL** | **429** | **11** | **Complete API layer** |

---

## ✅ Testing Checklist

When ready to test, verify:

- [ ] API client forwards requests to backend correctly
- [ ] Request logging shows in console (development mode)
- [ ] Response interceptor returns data directly
- [ ] Error handling catches API errors gracefully
- [ ] `bookTicket()` returns PNR on success
- [ ] `cancelTicket()` returns cancellation response
- [ ] `getSummary()` polls every 10 seconds
- [ ] `useAvailability()` cleanup prevents memory leaks
- [ ] `addBooking()` persists to localStorage
- [ ] `removeBooking()` removes by PNR
- [ ] Formatters return correct strings
- [ ] Status colors match design (green/yellow/red)

---

## 🎯 Ready for Implementation

All API layer and hooks are now complete:

✅ **API Layer** (3 files)
- axios client with interceptors
- booking endpoints
- status endpoints

✅ **Custom Hooks** (2 files)
- useAvailability (polling)
- useBookingHistory (localStorage)

✅ **Utilities** (1 file)
- formatters (pure functions)

**Next Phase:** Implement UI components (StatusBadge, LoadingSpinner, ErrorMessage) and pages (BookTicket, PNRStatus, TrainChart, BookingHistory).

---

**Implementation Date**: April 5, 2026  
**Status**: ✅ Complete  
**Lines of Code**: 429 (fully commented)
