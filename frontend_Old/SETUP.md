# Railway Reservation System - Phase 3 Frontend (React)

**Status**: 🛠️ **SCAFFOLDING COMPLETE** - Ready for implementation

## Quick Start

### Prerequisites
- Node.js 18+
- Backend API running on `http://localhost:3001` (Phase 2 completed)

### Installation & Setup

All dependencies are already installed. Start the development server:

```bash
cd frontend
npm run dev
```

Server will run on **`http://localhost:5173`**

### Development Commands

```bash
npm run dev       # Start Vite dev server (with HMR)
npm run build     # Build for production
npm run preview   # Preview production build locally
npm run lint      # Run ESLint
```

---

## Project Structure

```
frontend/
├── src/
│   ├── api/
│   │   ├── client.js          ✓ Axios instance (configured)
│   │   ├── bookingApi.js      ○ Booking endpoints
│   │   └── statusApi.js       ○ Status endpoints
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.jsx     ○ Top navbar + availability counter
│   │   │   └── Layout.jsx     ○ Layout wrapper
│   │   └── ui/
│   │       ├── StatusBadge.jsx    ○ Coloured status badge
│   │       ├── LoadingSpinner.jsx ○ Loading indicator
│   │       └── ErrorMessage.jsx   ○ Error alert
│   │
│   ├── pages/
│   │   ├── BookTicket.jsx     ○ Book new ticket
│   │   ├── PNRStatus.jsx      ○ Check PNR status
│   │   ├── TrainChart.jsx     ○ View train chart
│   │   └── BookingHistory.jsx ○ Booking history (localStorage)
│   │
│   ├── hooks/
│   │   ├── useAvailability.js    ○ Poll /api/status/summary every 10s
│   │   └── useBookingHistory.js  ○ localStorage CRUD operations
│   │
│   ├── utils/
│   │   └── formatters.js      ○ Helper functions
│   │
│   ├── App.jsx                ○ Router setup
│   ├── main.jsx               ✓ Entry point
│   └── index.css              ✓ Tailwind + base styles
│
├── vite.config.js             ✓ Vite config + /api proxy
├── tailwind.config.js         ✓ Tailwind configuration
├── postcss.config.js          ✓ PostCSS for Tailwind
├── package.json               ✓ Dependencies
└── README.md                  ← You are here
```

Legend: ✓ = Complete | ○ = Placeholder ready for implementation

---

## Installed Dependencies

### Core
- **react** (19.2.4) - UI library
- **react-router-dom** (6.x) - Routing

### Styling
- **tailwindcss** (3.x) - Utility-first CSS
- **postcss** (8.x) - CSS processing
- **autoprefixer** - CSS vendor prefixes
- **clsx** - Conditional className merging
- **tailwind-merge** - Tailwind class utilities
- **class-variance-authority** - Component variant system

### UI Components
- **@radix-ui/react-dialog** - Modal dialogs
- **@radix-ui/react-label** - Form labels
- **@radix-ui/react-select** - Select dropdowns
- **lucide-react** - Icon library

### HTTP & Data
- **axios** (1.14.0) - HTTP client

### Charting
- **recharts** - Data visualization library

**Total**: 13 packages + 95 peer dependencies

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Build** | Vite | Fast development & production builds |
| **Framework** | React 18 | Component-based UI |
| **Routing** | React Router v6 | Client-side navigation |
| **HTTP** | Axios | API communication |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **Components** | shadcn/ui (Radix) | Accessible UI components |
| **Icons** | Lucide React | SVG icon library |
| **Charts** | Recharts | Data visualization |
| **Storage** | localStorage | Client-side persistence |

---

## API Integration

### Proxy Configuration

**`vite.config.js`** already configured:
- `/api/*` requests → `http://localhost:3001/api/*`
- `/health` requests → `http://localhost:3001/health`

This eliminates CORS issues in development.

### API Client

**`src/api/client.js`** - Axios instance
- Base URL: auto-configured based on environment
- Timeout: 10 seconds
- Default headers: JSON

### Backend Endpoints

| Method | Route | Status |
|--------|-------|--------|
| POST | `/api/booking/book` | Ready for implementation |
| DELETE | `/api/booking/cancel/:pnr` | Ready for implementation |
| GET | `/api/status/status/:pnr` | Ready for implementation |
| GET | `/api/status/chart` | Ready for implementation |
| GET | `/api/status/summary` | Ready for implementation |
| GET | `/health` | Ready for implementation |

---

## Pages Overview

### 1. Book Ticket (`/book`)
- **Form Fields**: Name, Age, Gender, Preference
- **Validation**: Name (2-50 chars), Age (1-120), Gender (M/F), Preference (LOWER/MIDDLE/UPPER)
- **On Submit**: Call `bookingApi.bookTicket()`, show result
- **Success**: Display PNR, status, berth details
- **Integration**: Saves booking to localStorage via `useBookingHistory`

### 2. PNR Status (`/status`)
- **Form**: Single field for 6-digit PNR
- **On Submit**: Call `statusApi.getPassengerStatus(pnr)`
- **Display**: Passenger name, age, gender, status, berth info
- **Error Handling**: Show 404 if PNR doesn't exist

### 3. Train Chart (`/chart`)
- **Sections**:
  1. CONFIRMED berths (40 total)
  2. RAC seats (18 total)
  3. WAITLIST positions (10 total)
- **Load**: Call `statusApi.getTrainChart()`
- **Features**: Real-time updates, occupancy visualization

### 4. Booking History (`/history`)
- **Source**: localStorage (key: `railway_bookings`)
- **Columns**: PNR, Name, Age, Gender, Preference, Status, Timestamp, Actions
- **Actions**: Cancel booking (calls API), delete from history
- **Features**: Persistent across browser sessions

---

## Navbar Features

### Navigation Links
- 🎫 Book Ticket
- 🔍 PNR Status
- 📊 Train Chart
- 📜 Booking History
- 🏠 Home

### Live Availability Counter
- **Polls**: `/api/status/summary` every 10 seconds
- **Shows**:
  - Available berths (out of 40)
  - RAC occupied (out of 18)
  - Waitlist occupied (out of 10)
- **Updates**: Auto-refresh without page reload
- **Styling**: Color indicators (green=available, yellow=medium, red=full)

---

## Custom Hooks

### `useAvailability()`
```javascript
const { availableBerths, racOccupied, wlOccupied, loading, error } = useAvailability();
```
- **Polling**: Every 10 seconds
- **Cleanup**: Auto-unsubscribe on unmount
- **Error Handling**: Graceful fallback on API failure

### `useBookingHistory()`
```javascript
const { bookings, addBooking, removeBooking, clearHistory } = useBookingHistory();
```
- **Storage Key**: `railway_bookings`
- **Format**: Array of booking objects
- **Sync**: Updates trigger re-render automatically

---

## UI Components

### StatusBadge
- Props: `{ status }`
- Colors: Green (CONFIRMED), Yellow (RAC), Red (WAITLIST)
- Used in: PNR Status page, Booking History

### LoadingSpinner
- Animated loading indicator
- Used in: Form submissions, data fetching

### ErrorMessage
- Props: `{ message, onDismiss }`
- Dismissible alert
- Used in: Form errors, API failures

---

## Styling Approach

### Tailwind CSS
- **Utility-first**: Direct class application (`className="bg-blue-500 p-4"`)
- **Config**: Responsive breakpoints included
- **Custom Colors**: Override in `tailwind.config.js`

### Component Structure
```jsx
export default function MyComponent() {
  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow">
      {/* Content */}
    </div>
  );
}
```

### Responsive Design
- Mobile-first approach
- Breakpoints: `sm`, `md`, `lg`, `xl`, `2xl`
- Example: `className="text-sm md:text-base lg:text-lg"`

---

## Implementation Checklist

### Phase 3a: Core Utilities & Hooks
- [ ] Implement `src/api/bookingApi.js` (bookTicket, cancelBooking)
- [ ] Implement `src/api/statusApi.js` (getPassengerStatus, getTrainChart, getAvailabilitySummary)
- [ ] Implement `src/hooks/useAvailability.js` (polling logic)
- [ ] Implement `src/hooks/useBookingHistory.js` (localStorage CRUD)
- [ ] Implement `src/utils/formatters.js` (validation, formatting)

### Phase 3b: UI Components
- [ ] Implement `src/components/ui/StatusBadge.jsx`
- [ ] Implement `src/components/ui/LoadingSpinner.jsx`
- [ ] Implement `src/components/ui/ErrorMessage.jsx`

### Phase 3c: Layout
- [ ] Implement `src/components/layout/Navbar.jsx` (nav + availability)
- [ ] Implement `src/components/layout/Layout.jsx` (wrapper)

### Phase 3d: Pages
- [ ] Implement `src/pages/BookTicket.jsx` (form + booking)
- [ ] Implement `src/pages/PNRStatus.jsx` (status lookup)
- [ ] Implement `src/pages/TrainChart.jsx` (chart display)
- [ ] Implement `src/pages/BookingHistory.jsx` (history table)

### Phase 3e: Router
- [ ] Implement `src/App.jsx` (routes + Layout wrapper)

---

## Development Workflow

### 1. Start the Backend
```bash
cd ../api
npm start
```

### 2. Start the Frontend
```bash
cd frontend
npm run dev
```

### 3. Open Browser
Visit `http://localhost:5173`

### 4. Make Changes
- Edit files in `src/`
- Vite HMR (Hot Module Reload) applies changes instantly
- No manual refresh needed

### 5. Build for Production
```bash
npm run build
# Output: dist/
```

---

## Troubleshooting

### "Cannot connect to /api"
- Ensure backend is running on `http://localhost:3001`
- Check `vite.config.js` proxy configuration
- Look at browser Network tab for requests

### "Port 5173 already in use"
```bash
npm run dev -- --port 3000
```

### "Module not found" errors
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
npm run dev
```

### Hot Module Reload (HMR) not working
- Restart dev server: `Ctrl+C` then `npm run dev`
- Check that file changes are being saved

---

## Next Steps

1. ✅ **Scaffolding**: Complete (you are here)
2. 🔄 **Implementation**: Implement components & pages
3. 🧪 **Testing**: Test API integration
4. 🚀 **Deployment**: Build & deploy

---

## File Size & Performance

### Bundle Estimates (production build)
- React + Router: ~45 KB
- Tailwind CSS: ~15 KB
- Recharts: ~60 KB
- Other: ~30 KB
- **Total**: ~150 KB (gzipped)

### Load Time
- Dev server: <1 second
- Production: <2 seconds (on normal connection)

---

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

---

## Documentation Files

- **README.md** ← You are here
- **PROJECT_INDEX.md** (root) - Full project overview
- **API_TESTING_GUIDE.md** - Backend API testing

---

**Version**: 3.0 (Phase 3 Scaffolding Complete)  
**Last Updated**: April 5, 2026  
**Status**: 🛠️ Ready for Implementation
