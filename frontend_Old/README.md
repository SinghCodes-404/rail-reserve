# Railway Reservation System - React Frontend

Modern React 18 frontend for the Railway Reservation System with real-time availability tracking, booking management, and ticket visualization.

---

## 📋 Prerequisites

- **Node.js**: 18.0.0 or higher
- **Backend API**: Running on `http://localhost:3001`
- **npm**: 9.0.0 or higher (comes with Node.js)

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

The frontend will be available at **`http://localhost:5173`**

### 3. Verify Setup

- Open browser to `http://localhost:5173`
- You should see the booking form page
- Check browser console for any errors
- Verify navbar appears with live availability counter

### 4. Building for Production

```bash
npm run build
```

This creates an optimized production build in `dist/` folder.

### 5. Preview Production Build

```bash
npm run preview
```

---

## 📱 Page Descriptions

### 1. **BookTicket** (`/`)
Main booking interface where users fill out a form with passenger details and berth preferences. After submission, displays confirmation card with PNR and booking status. This is the entry point for new bookings.

### 2. **PNRStatus** (`/status`)
Search and lookup page where users enter a 6-digit PNR to check current ticket status. Shows passenger details, berth assignment, and allows ticket cancellation. Can be pre-filled from BookingHistory by clicking "Check Live Status".

### 3. **TrainChart** (`/chart`)
Real-time occupancy visualization showing the complete train passenger chart. Includes stacked bar chart for occupancy overview and three detailed tables (Confirmed, RAC, Waitlist) with all passenger information and berth assignments.

### 4. **BookingHistory** (`/history`)
Displays all bookings made in the current browser session, stored in localStorage. Shows live status with promotion notifications, and allows users to check live status, remove bookings, or clear entire history. Auto-syncs statuses on page load.

---

## 🎯 How The Live Availability Counter Works

The **Navbar component** includes a live counter showing real-time availability:

```
📊 Available: 45 | RAC: 8/18 | Waitlist: 9/10
```

**Implementation Details**:
1. **Custom Hook**: `useAvailability()` uses `setInterval()` to poll the API every 10 seconds
2. **API Call**: Fetches `/api/status/summary` endpoint
3. **Data**: Returns `{ availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, totalCapacity }`
4. **Update**: Counter updates automatically without page refresh
5. **Cleanup**: Interval is cleared when component unmounts (no memory leaks)

**Why 10 seconds?**
- Fast enough for real-time feel
- Doesn't overload the server
- Balances freshness with performance

**Location**: Top-right of Navbar, visible on all pages

---

## 💾 How localStorage History Works

### What It Stores

The **BookingHistory** page persists all bookings in browser localStorage under the key `railway_booking_history`.

**Each booking object contains**:
```javascript
{
  pnr: "123456",
  name: "John Doe",
  age: 35,
  gender: "M",
  preference: "LOWER",
  status: "CONFIRMED",
  berthNumber: 5,
  berthType: "LOWER",
  bookedAt: "2026-04-05T14:30:00.000Z"
}
```

### How It Works

1. **Adding**: When booking succeeds, `useBookingHistory.addBooking()` saves to localStorage
2. **Reading**: On BookingHistory page load, hook loads all bookings from localStorage
3. **Live Sync**: Page auto-fetches latest status from API (doesn't update localStorage)
4. **Updating**: User can remove individual bookings or clear all at once
5. **Persistence**: Data survives page refreshes and browser restarts

### Limitations

⚠️ **Important**: This data is CLIENT-SIDE ONLY. It's NOT synced with backend database.

**Limitations**:
- ❌ Data is lost if browser cache/cookies are cleared
- ❌ Each browser/device has separate history
- ❌ Maximum storage ~5-10 MB (browser dependent)
- ❌ Can't share history between devices
- ❌ Won't recover if localStorage is corrupted
- ❌ Private/Incognito windows don't persist data

**Design Note**: This is intentional. The history is a convenience feature, not the source of truth. The actual booking exists on the backend (via PNR), which is queried for live status.

### Best Practices

- Use **"Check Live Status"** button to get the latest server status
- Don't rely solely on history for critical operations
- Clear history if experiencing issues
- For important bookings, save/export the PNR elsewhere

---

## 🏗️ Project Structure

```
src/
├── App.jsx                 # Main app with routes
├── main.jsx               # React entry point
├── index.css              # Tailwind CSS imports
│
├── api/                   # API integration
│   ├── client.js          # Axios configuration
│   ├── bookingApi.js      # /booking endpoints
│   └── statusApi.js       # /status endpoints
│
├── hooks/                 # Custom React hooks
│   ├── useAvailability.js # 10s polling for live counter
│   └── useBookingHistory.js # localStorage CRUD
│
├── utils/                 # Helper functions
│   └── formatters.js      # Data formatting utilities
│
├── components/            # Reusable components
│   ├── ui/                # Basic UI components
│   │   ├── StatusBadge.jsx
│   │   ├── LoadingSpinner.jsx
│   │   └── ErrorMessage.jsx
│   └── layout/            # Layout components
│       ├── Navbar.jsx     # Navigation bar
│       └── Layout.jsx     # Page wrapper
│
└── pages/                 # Full page components
    ├── BookTicket.jsx    # Booking form
    ├── PNRStatus.jsx     # Status lookup
    ├── TrainChart.jsx    # Occupancy chart
    └── BookingHistory.jsx # History view
```

---

## 🔌 API Integration

### Endpoints Used

| Method | Endpoint | Page | Purpose |
|--------|----------|------|---------|
| POST | `/api/booking/book` | BookTicket | Submit booking |
| DELETE | `/api/booking/cancel/:pnr` | PNRStatus | Cancel ticket |
| GET | `/api/status/summary` | Navbar | Availability counter |
| GET | `/api/status/status/:pnr` | PNRStatus, BookingHistory | Get ticket details |
| GET | `/api/status/chart` | TrainChart | Full train occupancy |

### Proxy Configuration

All API calls are proxied through Vite dev server:
- Frontend URL: `http://localhost:5173/api/*`
- Proxied to: `http://localhost:3001/api/*`

This is configured in `vite.config.js` and handles CORS automatically during development.

---

## 🛠️ Development

### Available Commands

```bash
# Install dependencies
npm install

# Start development server (hot reload enabled)
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```

### Key Technologies

- **React 18**: Frontend framework
- **React Router v6**: Client-side routing
- **Tailwind CSS**: Utility-first styling
- **Vite 5**: Ultra-fast build tool
- **Axios**: HTTP client
- **Recharts**: Data visualization
- **lucide-react**: Icon library

### Code Style

The codebase follows these conventions:
- **Components**: Functional components with hooks
- **Imports**: Organized in sections (React, libraries, local)
- **Naming**: PascalCase for components, camelCase for variables
- **Comments**: JSDoc-style for complex functions
- **Styling**: Tailwind utility classes (no inline styles)

---

## 📸 Screenshots

> 🖼️ Add screenshots here showing:
> - BookTicket form page
> - PNRStatus search results
> - TrainChart with occupancy visualization
> - BookingHistory card grid
> - Mobile view on all pages

---

## 🐛 Troubleshooting

### "Cannot GET /status" Error

**Problem**: Routing not working, pages show 404

**Solution**:
1. Ensure App.jsx has BrowserRouter wrapper
2. Check that routes are defined correctly
3. Clear browser cache and hard reload (Ctrl+Shift+R)

### "API call failed" Error

**Problem**: Frontend can't reach backend

**Solution**:
1. Ensure backend is running on `http://localhost:3001`
2. Check that Vite proxy is configured (`vite.config.js`)
3. Verify `/health` endpoint responds: `curl http://localhost:3001/health`
4. Check browser console for specific error

### No Data in Tables

**Problem**: TrainChart or tables show empty

**Solution**:
1. Ensure backend API is running
2. Book a ticket via BookTicket page first
3. Then check TrainChart page
4. Look for error messages in browser console

### localStorage Not Working

**Problem**: History not persisting between page reloads

**Solution**:
1. Check browser storage isn't full
2. Verify localStorage is enabled (not in private mode)
3. Clear browser cache and try again
4. Try a different browser
5. Check browser console for storage errors

---

## 📊 Performance Tips

1. **Production Build**: Always use `npm run build` for production, not dev server
2. **Lazy Loading**: Pages are code-split via React Router (automatic)
3. **API Calls**: The live counter polls every 10 seconds, not more frequently
4. **localStorage**: Limited to ~10MB per domain
5. **Images**: Optimize any images before adding to public/

---

## 🔐 Security Notes

- ✅ **Input Validation**: All forms validate on client AND server
- ✅ **HTTPS Ready**: Use HTTPS in production
- ✅ **CORS**: Proxy handles CORS in development
- ✅ **XSS Protection**: React auto-escapes content
- ✅ **PII**: No sensitive data stored in localStorage

---

## 🤝 Contributing

Guidelines for contributors:
1. Use existing patterns (hooks, API calls, components)
2. Follow the component structure
3. Add comments for complex logic
4. Test on mobile and desktop
5. Check console for warnings/errors

---

## 📄 License

Part of the Railway Reservation System project.

---

## 🎯 Next Steps

1. **Start the frontend**: `npm install && npm run dev`
2. **Open browser**: `http://localhost:5173`
3. **Book a ticket**: Fill out BookTicket form
4. **Check status**: Go to PNRStatus page
5. **View chart**: Go to TrainChart page
6. **Check history**: Go to BookingHistory page

---

## 📞 Support

For issues or questions:
1. Check browser console for error messages
2. Verify backend is running on port 3001
3. Try clearing cache and reloading
4. Check this README's troubleshooting section

---

**Last Updated**: April 5, 2026  
**Status**: Production Ready ✅  
**Version**: 1.0.0

