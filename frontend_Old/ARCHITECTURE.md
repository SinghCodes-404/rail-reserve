# 🏗️ Railway Reservation Frontend - Architecture & Data Flow

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     React Frontend (Vite)                       │
│                      http://localhost:5173                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                    Vite Proxy Config
                    /api → localhost:3001
                              │
┌─────────────────────────────────────────────────────────────────┐
│                  Node.js Backend (Express)                       │
│                    http://localhost:3001                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## Frontend Component Hierarchy

```
App (Router)
├── BrowserRouter
├── Routes
│   ├── Route / → BookTicket
│   │   ├── Layout
│   │   │   ├── Navbar
│   │   │   │   ├── NavLink × 4
│   │   │   │   └── useAvailability (polling)
│   │   │   └── Main Content
│   │   │       └── Form + Result Card
│   │   └── useBookingHistory
│   │
│   ├── Route /status → PNRStatus (+ useLocation for pre-fill)
│   │   ├── Layout
│   │   │   ├── Navbar
│   │   │   └── Main Content
│   │   │       ├── Search Bar
│   │   │       └── Passenger Details + Cancel Button
│   │   ├── useLocation (for state pre-fill)
│   │   └── useBookingHistory
│   │
│   ├── Route /chart → TrainChart
│   │   ├── Layout
│   │   │   ├── Navbar
│   │   │   └── Main Content
│   │   │       ├── BarChart (Recharts)
│   │   │       ├── Confirmed Table
│   │   │       ├── RAC Table
│   │   │       └── Waitlist Table
│   │   └── Refresh Button
│   │
│   ├── Route /history → BookingHistory
│   │   ├── Layout
│   │   │   ├── Navbar
│   │   │   └── Main Content
│   │   │       ├── Booking Cards (grid)
│   │   │       ├── Delete Button per Card
│   │   │       ├── View PNR Link (→ /status with state)
│   │   │       └── Clear All Button
│   │   ├── useBookingHistory
│   │   ├── Promise.allSettled (live sync)
│   │   └── StatusBadge × n
│   │
│   └── Route * → Navigate to /
```

---

## Data Flow Diagrams

### 1. Booking Flow

```
BookTicket Page
      │
      ├─ User fills form
      │
      ├─ Form Validation
      │  └─ Name, Age, Gender, Preference
      │
      ├─ API Call
      │  └─ POST /api/booking/book
      │     └─ Backend
      │
      ├─ Response with PNR
      │  ├─ pnr
      │  ├─ status (CONFIRMED, RAC, WAITLIST)
      │  ├─ berthNumber/berthType (if CONFIRMED)
      │  ├─ racSlot (if RAC)
      │  └─ wlPosition (if WAITLIST)
      │
      ├─ Save to localStorage
      │  └─ STORAGE_KEY: 'railway_booking_history'
      │
      └─ Display Result Card
         └─ Show Promotions if any
```

### 2. PNR Status Lookup Flow

```
Option A: Direct Search
PNRStatus Page
      │
      ├─ User enters PNR (6 digits)
      │
      ├─ User clicks Search or presses Enter
      │
      └─ API Call
         ├─ GET /api/status/status/:pnr
         │
         ├─ Success Response
         │  └─ passenger { name, age, gender, status, berthInfo, pnr }
         │
         └─ Display Passenger Details

Option B: From BookingHistory (Pre-fill)
BookingHistory Page
      │
      ├─ User clicks "View PNR"
      │
      ├─ navigate('/status', { state: { pnr } })
      │
      └─ PNRStatus Page receives location.state.pnr
         │
         ├─ useEffect detects location.state?.pnr
         │
         ├─ Auto-fill input
         │
         ├─ Auto-search
         │
         └─ Display Passenger Details (pre-filled)
```

### 3. Cancellation Flow

```
PNRStatus Page (with passenger loaded)
      │
      ├─ User clicks Cancel Ticket
      │
      ├─ Confirmation dialog
      │
      ├─ API Call
      │  └─ DELETE /api/booking/cancel/:pnr
      │     └─ Backend
      │
      ├─ Response with Promotions
      │  └─ Array of promotion chains triggered
      │
      ├─ Remove from localStorage
      │
      └─ Display Success Message
         └─ Show Promotions triggered
```

### 4. Train Chart Flow

```
TrainChart Page
      │
      ├─ useEffect on mount
      │
      ├─ API Call
      │  └─ GET /api/status/chart
      │     └─ Backend
      │
      ├─ Response with Chart Data
      │  ├─ confirmed: [{ name, berthNumber, berthType, gender, age }, ...]
      │  ├─ rac: [{ name, racSlot, gender, age }, ...]
      │  └─ waitlist: [{ name, wlPosition, gender, age }, ...]
      │
      ├─ Render Components
      │  ├─ BarChart (occupancy visualization)
      │  ├─ Confirmed Table
      │  ├─ RAC Table
      │  └─ Waitlist Table
      │
      └─ Refresh Button
         └─ Re-fetch and re-render
```

### 5. Live Availability Counter Flow

```
Navbar Component
      │
      ├─ useAvailability Hook
      │  ├─ Initial fetch on mount
      │  └─ Set interval: 10 seconds
      │
      ├─ API Call (repeating)
      │  └─ GET /api/status/summary
      │     ├─ availableBerths
      │     ├─ racOccupied
      │     ├─ racTotal
      │     ├─ wlOccupied
      │     ├─ wlTotal
      │     └─ totalCapacity
      │
      ├─ Update State
      │
      ├─ Render Counter
      │  └─ Display live availability numbers
      │
      └─ Cleanup on unmount
         └─ Clear interval (prevent memory leak)
```

### 6. Booking History Live Sync Flow

```
BookingHistory Page
      │
      ├─ Load history from localStorage
      │
      ├─ useEffect on mount
      │
      ├─ For each booking in history:
      │  └─ Parallel API Call
      │     └─ GET /api/status/status/:pnr
      │
      ├─ Promise.allSettled (wait all)
      │  └─ Collect results (success or failure)
      │
      ├─ Build liveStatuses object
      │  ├─ key: pnr
      │  └─ value: passenger details
      │
      ├─ Update State
      │
      ├─ Render Cards with Live Status
      │  ├─ Show booking info
      │  ├─ Show LIVE status (not cached)
      │  ├─ Show berth/slot info
      │  ├─ Show action buttons (View, Delete)
      │  └─ StatusBadge (color-coded)
      │
      └─ Delete Booking on demand
         ├─ Remove from localStorage
         └─ Update display
```

---

## State Management Flow

### Component State (React.useState)

```
BookTicket
├─ formData (object) - Form input values
├─ validationErrors (object) - Form validation errors
├─ loading (boolean) - API call in progress
├─ error (string) - Error message
└─ bookingResult (object) - Booking result to display

PNRStatus
├─ pnrInput (string) - PNR being searched
├─ loading (boolean) - API call in progress
├─ error (string) - Error message
├─ passenger (object) - Passenger details
├─ searched (boolean) - Search attempted
└─ cancelSuccess (object) - Cancellation result

TrainChart
├─ chartData (object) - Chart data from API
├─ loading (boolean) - API call in progress
└─ error (string) - Error message

BookingHistory
├─ liveStatuses (object) - PNR → passenger status mapping
└─ syncing (boolean) - Live sync in progress

Navbar
├─ data (object) - Availability data from API
├─ loading (boolean) - API call in progress
└─ error (string) - Error message
```

### Custom Hook State (React.useState)

```
useBookingHistory
├─ history (array) - Array of booking objects
└─ Methods: addBooking, removeBooking, clearHistory

useAvailability
├─ data (object) - Availability data
├─ loading (boolean) - API call in progress
├─ error (string) - Error message
└─ Methods: refetch (manual trigger)
```

### Context/Browser State

```
localStorage
├─ Key: 'railway_booking_history'
└─ Value: JSON stringified array of bookings

React Router State (location.state)
├─ Passed via: navigate('/path', { state: { data } })
└─ Received via: useLocation() hook
   └─ Example: PNRStatus receives { pnr } from BookingHistory
```

---

## API Call Pattern

### All API Calls Follow This Pattern

```javascript
// 1. Set loading state
setLoading(true);
setError(null);

// 2. Try to call API
try {
  const response = await apiFunction();
  
  // 3. Update state with response
  setState(response);
  
} catch (err) {
  // 4. Handle error
  setError(err.message || 'Default error message');
  
} finally {
  // 5. Always clear loading
  setLoading(false);
}
```

### Error Handling Chain

```
User Action
    ↓
API Call in try block
    ↓
Error Thrown
    ↓
Caught in catch block
    ↓
Error normalized by interceptor
    ↓
User-friendly message extracted
    ↓
Error state updated
    ↓
UI displays error with optional retry
```

---

## Component Communication

### Props Drilling

```
App
└── BookTicket (no props needed - uses hooks)
└── PNRStatus (no props needed - uses hooks + location)
└── TrainChart (no props needed - uses hooks)
└── BookingHistory (no props needed - uses hooks)

Layout
├── Navbar
│   └── useAvailability hook (self-contained)
└── Children (pages)

StatusBadge (props: status)
LoadingSpinner (props: size, message)
ErrorMessage (props: message, onRetry)
```

### State Passing Between Pages

```
BookingHistory Page
    │
    ├─ User clicks "View PNR {123456}"
    │
    └─ navigate('/status', { state: { pnr: '123456' } })
                                     ↓
                        React Router state object
                                     ↓
                            PNRStatus Page
                                     │
                        useLocation() returns location
                        location.state.pnr === '123456'
                                     │
                        useEffect detects change
                                     │
                        Pre-fill pnrInput
                                     │
                        Auto-search
```

---

## localStorage Management

### Structure

```
localStorage['railway_booking_history'] = [
  {
    pnr: '123456',
    name: 'John Doe',
    age: 35,
    gender: 'M',
    preference: 'LOWER',
    status: 'CONFIRMED',
    berthNumber: 5,
    berthType: 'LOWER',
    bookedAt: '2024-04-05T14:30:00.000Z',
    (additional fields from API response)
  },
  {
    pnr: '654321',
    name: 'Jane Smith',
    age: 28,
    gender: 'F',
    preference: 'MIDDLE',
    status: 'RAC',
    racSlot: 2,
    bookedAt: '2024-04-05T15:45:00.000Z',
    (additional fields from API response)
  },
  // ... more bookings
]
```

### Operations

```
READ (on mount)
└─ localStorage.getItem('railway_booking_history')
   └─ Parse JSON
   └─ Set to React state

CREATE (add booking)
├─ Create new booking object with timestamp
├─ Prepend to array (newest first)
├─ Update React state
└─ localStorage.setItem() with JSON stringified array

UPDATE (implicit through booking)
└─ Not explicitly updated - only read and create

DELETE (remove specific)
├─ Filter out booking by PNR
├─ Update React state
└─ localStorage.setItem() with remaining items

DELETE (clear all)
├─ Set state to empty array
└─ localStorage.removeItem() completely
```

---

## API Integration

### 5 Endpoints Summary

```
1. POST /api/booking/book
   Input:  { name, age, gender, preference }
   Output: { pnr, status, berthNumber?, berthType?, racSlot?, wlPosition? }
   Used by: BookTicket

2. DELETE /api/booking/cancel/:pnr
   Input:  URL parameter :pnr
   Output: { message, promotions }
   Used by: PNRStatus

3. GET /api/status/summary
   Input:  None
   Output: { availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, totalCapacity }
   Used by: Navbar (every 10 seconds)

4. GET /api/status/status/:pnr
   Input:  URL parameter :pnr
   Output: { passenger: { name, age, gender, status, berthNumber?, berthType?, racSlot?, wlPosition? } }
   Used by: PNRStatus, BookingHistory

5. GET /api/status/chart
   Input:  None
   Output: { confirmed: [...], rac: [...], waitlist: [...], generatedAt }
   Used by: TrainChart
```

### Request Interceptor

```
Before sending request
    ↓
Log: 📡 {METHOD} {URL}
    ↓
Continue request
```

### Response Interceptor

```
Success Response
    ↓
Return response.data directly
    ↓
Component receives clean data

Error Response
    ↓
Extract error message from:
  1. error.response.data.error
  2. error.response.data.message
  3. error.message
  4. 'An error occurred' (fallback)
    ↓
Create clean Error object
    ↓
Add originalError and status properties
    ↓
Component receives clean error
```

---

## Routing Map

```
URL        Component       Features
────────────────────────────────────────────────
/          BookTicket      Form, Booking, Result
/status    PNRStatus       Search, Lookup, Cancel, Pre-fill
/chart     TrainChart      Chart, Tables, Refresh
/history   BookingHistory  Cards, Sync, Delete, Navigate to /status
*          →/              Catch-all redirect

Navigation Style: Client-side (React Router)
No page reloads
Instant transitions
State persistence via localStorage
```

---

## Performance Optimizations

```
1. Lazy Loading
   └─ React Router code splitting (implicit with Vite)

2. API Polling
   └─ 10-second intervals (not too frequent)
   └─ Cleanup to prevent memory leaks

3. Promise.allSettled
   └─ Parallel API calls instead of sequential
   └─ BookingHistory syncs multiple PNRs at once

4. localStorage
   └─ Reduces API calls for history
   └─ Instant page load

5. Tailwind CSS
   └─ Utility classes (no extra CSS)
   └─ No unused styles in bundle

6. Recharts
   └─ Lightweight charting library
   └─ Only imported on TrainChart page
```

---

## Error Recovery

```
API Error
    ↓
Caught in catch block
    ↓
Error message set
    ↓
UI shows ErrorMessage component
    ↓
If onRetry provided
    └─ User clicks "Try Again"
    └─ Function re-executes
    
If no onRetry
    └─ User manually triggers action
    └─ Function re-executes
```

---

## Mobile Responsiveness

```
Grid Layouts
├─ grid-cols-1 (mobile)
├─ md:grid-cols-2 (tablet)
└─ lg:grid-cols-3 (desktop)

Navbar
├─ flex layout
├─ flex-col on mobile (responsive menu possible)
└─ flex-row on desktop

Tables
├─ Responsive tables with overflow-x
├─ Font sizes adjust for mobile
└─ Padding reduces on mobile

Forms
├─ Full width on mobile
├─ Centered on desktop
└─ Responsive input sizes
```

---

## Summary

This architecture provides:
- ✅ Clean separation of concerns
- ✅ Scalable component structure
- ✅ Efficient state management
- ✅ Proper error handling
- ✅ Good performance
- ✅ Mobile responsiveness
- ✅ Live data updates
- ✅ Cross-page state passing
- ✅ localStorage persistence
- ✅ Easy to test and maintain
