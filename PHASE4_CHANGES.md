# Phase 4: Premium Frontend — Change Log

**Date:** 2026-04-11  
**Status:** Complete & Verified  
**Build:** 0 errors, 0 warnings · 481 kB JS / 39 kB CSS (gzip: 153 kB / 7.7 kB)

---

## Stack

- **React 18** + **Vite 8** + **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **Framer Motion** — purposeful animations throughout
- **Radix UI** — accessible dialog primitives
- **Lucide React** — icon library
- **Axios** — HTTP client with interceptors

---

## Design System

### Color Palette (`@theme` in `index.css`)
- Brand: Sapphire blue — `brand-500: #4361ee`, `brand-600: #3a56d4`
- Surfaces: `surface-50: #f8f9fc` (page bg), `surface-100: #f1f3f9` (skeletons), `surface-200: #e2e6ef` (borders)
- Status — CONFIRMED: `emerald-500`, RAC: `amber-500`, WAITLIST: `rose-500`

### Elevation
- `shadow-soft` — cards at rest
- `shadow-medium` — cards on hover / modal bg
- `shadow-elevated` — modals, toasts, tooltips

### Typography
- Font: **Inter** (variable weight, Google Fonts)
- Monospace: system `font-mono` for PNRs, berth numbers

---

## Project Structure

```
frontend/src/
  api/           client.js (axios), booking.js, status.js, admin.js
  components/
    ui/           Button, Card, Input, RadioCardGroup, StatusBadge,
                  Skeleton variants, EmptyState, ProgressRing,
                  Modal, AvailabilityPill
    layout/       AppShell, Navbar, MobileNav, PageHeader
    chart/        CoachVisualization, Compartment, BerthCell, ChartLegend
  context/        ToastContext (context-based notification system)
  hooks/          useAvailability (15s polling), useBookingHistory (localStorage)
  lib/            cn.js, constants.js (COMPARTMENT_MAP, STATUS_STYLES), animations.js
  pages/          Dashboard, BookTicket, PNRStatus, TrainChart, BookingHistory
```

---

## Pages

### Dashboard (`/`)
- Hero section with gradient background
- 3 stat cards with animated SVG **ProgressRings** (emerald/amber/rose, animates on load)
- 3 quick-action cards with hover lift effect (Book, Check PNR, Chart)
- Recent bookings strip (last 3 from localStorage)
- Data: `useAvailability` hook (15s polling)

### Book Ticket (`/book`)
- Two-panel layout: form (2/3) + sticky sidebar (1/3)
- **RadioCardGroup** for gender (2 cards) and berth preference (3 cards) with animated checkmark
- Age-reactive: contextual amber tip appears when age ≥ 60; berth options show "Recommended" badge
- Success: **full-screen modal** slides up with animated checkmark, PNR, copy button, confetti-free celebration
- Status: 201 CONFIRMED / 202 RAC/WL / 422 all-full handled distinctly
- Error: toast + inline message, form preserved (not cleared)

### PNR Status (`/status`)
- Large monospace input with 6 progress-dots below (fills as user types)
- URL param support: `/status?pnr=123456` auto-searches on mount
- Result: **physical ticket-style card** — gradient header, dashed perforation line, body with details
- Status-specific info box (emerald/amber/rose tinted)
- Cancel flow: Radix-like confirmation Modal → shows promotion chain on success
- States: loading skeleton, not-found EmptyState, cancel-success with promotions

### Train Chart (`/chart`) — Flagship
- **Visual coach cross-section** — 8 compartment columns, each with 4 berth cells stacked top-to-bottom (UPPER / MIDDLE / LOWER-A / LOWER-B)
- Berth cells color-coded by type: LOWER=blue, MIDDLE=violet, UPPER=amber, available=dashed gray
- **Hover tooltip** on occupied berths shows passenger name, age, gender, PNR — click navigates to `/status?pnr=X`
- Stagger animations: bays enter left→right (50ms delay), cells top→bottom (30ms)
- Horizontal scroll on mobile with "Swipe" hint
- RAC/WL sections as responsive card grids below
- Stat pills: Confirmed X/32, RAC X/18, WL X/10, Available X
- Refresh button (rotating icon during fetch)

### Booking History (`/history`)
- Card grid (2-col desktop, 1-col mobile) from localStorage
- Live status sync on mount via `Promise.allSettled`
- Promotion indicator badge when live status is upgraded from stored
- AnimatePresence exit animation when removing a card
- Clear All with confirmation modal
- Empty state with CTA

---

## Components

### Navbar
- Sticky, `backdrop-blur-md` frosted glass
- Animated tab indicator slides between nav links using Framer Motion **`layoutId`** (the signature Airbnb pattern)
- `AvailabilityPill` on right — expands to full RAC/WL breakdown on hover
- Mobile: bottom tab bar (5 icons + labels, active = brand-500)

### Toast System
- Context-based, renders in a portal
- 5 variants: success (emerald), error (rose), info (brand), warning (amber), promotion (emerald bg)
- Position: bottom-right desktop, `bottom-20` mobile (above tab bar)
- Auto-dismiss: 5s success/info, 8s error/warning
- Enter: slide from right (spring), exit: slide right
- Max 3 toasts stacked with Framer Motion `layout`

### Skeleton Loading
- Shimmer animation (gradient sweep, not plain pulse)
- `SkeletonCard`, `SkeletonStatCard`, `SkeletonBerthGrid`, `SkeletonTicketCard`
- Every page has matching skeletons — no blank-screen flash

---

## API Integration

- `api/client.js` — Axios instance at `/api`, interceptors extract `.data` and clean errors
- Vite proxy `/api → localhost:3001`, `/health → localhost:3001`
- HTTP status codes handled distinctly: 201 CONFIRMED, 202 RAC/WL, 422 all-full, 404 not-found, 503 engine down

---

## Pre-fix included
- `api/src/controllers/statusController.js` — fixed hardcoded `totalCapacity: 40` to use engine's reported value (32)

---

## Verification

```bash
cd frontend && npm run dev        # opens localhost:5173
# Build: npm run build (0 errors, 0 warnings)
```

**Golden path:**
1. Dashboard → stat rings animate, quick actions glow on hover
2. Book Ticket → fill form, see RadioCard selection animations → submit → success modal with PNR
3. PNR Status → paste PNR → ticket card with gradient header and perforation → cancel → see promotion chain
4. Train Chart → visual coach with berth colors → hover for passenger tooltip → click navigates to status
5. History → see recent bookings → status syncs live → remove with exit animation

**Compartment berth mapping (constants.js):**
| Bay | UPPER | MIDDLE | LOWER-A | LOWER-B |
|-----|-------|--------|---------|---------|
| 1–8 | 17–24 | 9–16 | 1–8 | 25–32 |
