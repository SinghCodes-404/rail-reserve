#!/bin/bash
# Phase 3 Frontend Scaffolding - Complete Commands Reference
# This file documents all commands that were run to scaffold the frontend

# ═════════════════════════════════════════════════════════════════════════════
# PHASE 3 SCAFFOLDING - COMPLETE COMMAND REFERENCE
# ═════════════════════════════════════════════════════════════════════════════

# Navigate to project root
cd /mnt/extra_linux_space/Linux\ codes/projects/railway

# ═════════════════════════════════════════════════════════════════════════════
# STEP 1: CREATE VITE REACT PROJECT
# ═════════════════════════════════════════════════════════════════════════════

npm create vite@latest frontend -- --template react

# Output:
# ✓ Created frontend project
# ✓ Installed 151 packages
# ✓ Started dev server on http://localhost:5173

# (Optional) Ctrl+C to stop the dev server and continue


# ═════════════════════════════════════════════════════════════════════════════
# STEP 2: NAVIGATE TO FRONTEND DIRECTORY
# ═════════════════════════════════════════════════════════════════════════════

cd frontend


# ═════════════════════════════════════════════════════════════════════════════
# STEP 3: INSTALL TAILWIND CSS DEPENDENCIES
# ═════════════════════════════════════════════════════════════════════════════

npm install -D tailwindcss postcss autoprefixer

# Output:
# ✓ Added 4 packages
# ✓ Total: 156 packages


# ═════════════════════════════════════════════════════════════════════════════
# STEP 4: INITIALIZE TAILWIND CONFIG FILES
# ═════════════════════════════════════════════════════════════════════════════

# Manual creation (automatic command had issues):
# Created:
# - tailwind.config.js
# - postcss.config.js


# ═════════════════════════════════════════════════════════════════════════════
# STEP 5: INSTALL ALL REMAINING DEPENDENCIES
# ═════════════════════════════════════════════════════════════════════════════

npm install \
  axios \
  react-router-dom \
  recharts \
  @radix-ui/react-dialog \
  @radix-ui/react-label \
  @radix-ui/react-select \
  lucide-react \
  clsx \
  tailwind-merge \
  class-variance-authority

# Output:
# ✓ Added 114 packages
# ✓ Total: 270 packages


# ═════════════════════════════════════════════════════════════════════════════
# FINAL PROJECT STRUCTURE
# ═════════════════════════════════════════════════════════════════════════════

# Created folder structure:
# frontend/src/
# ├── api/
# │   ├── client.js               # Axios instance
# │   ├── bookingApi.js           # Booking API functions
# │   └── statusApi.js            # Status API functions
# │
# ├── components/
# │   ├── layout/
# │   │   ├── Navbar.jsx          # Navigation + availability
# │   │   └── Layout.jsx          # Layout wrapper
# │   └── ui/
# │       ├── StatusBadge.jsx     # Status badge component
# │       ├── LoadingSpinner.jsx  # Loading spinner
# │       └── ErrorMessage.jsx    # Error message component
# │
# ├── pages/
# │   ├── BookTicket.jsx          # Book new ticket page
# │   ├── PNRStatus.jsx           # PNR status page
# │   ├── TrainChart.jsx          # Train chart page
# │   └── BookingHistory.jsx      # Booking history page
# │
# ├── hooks/
# │   ├── useAvailability.js      # Poll availability hook
# │   └── useBookingHistory.js    # localStorage hook
# │
# ├── utils/
# │   └── formatters.js           # Utility functions
# │
# ├── App.jsx                     # Router setup
# ├── main.jsx                    # Entry point
# └── index.css                   # Tailwind CSS


# ═════════════════════════════════════════════════════════════════════════════
# NEXT: START DEVELOPMENT
# ═════════════════════════════════════════════════════════════════════════════

# Terminal 1: Start backend API
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api
npm start
# Runs on http://localhost:3001

# Terminal 2: Start frontend dev server
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm run dev
# Runs on http://localhost:5173

# Then open http://localhost:5173 in your browser


# ═════════════════════════════════════════════════════════════════════════════
# USEFUL COMMANDS
# ═════════════════════════════════════════════════════════════════════════════

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint


# ═════════════════════════════════════════════════════════════════════════════
# DEPENDENCY SUMMARY
# ═════════════════════════════════════════════════════════════════════════════

# Core Framework
# - react@19.2.4
# - react-router-dom@6.x

# Styling
# - tailwindcss@3.x
# - postcss@8.x
# - autoprefixer@10.x

# Components & UI
# - @radix-ui/react-dialog
# - @radix-ui/react-label
# - @radix-ui/react-select
# - lucide-react
# - clsx
# - tailwind-merge
# - class-variance-authority

# HTTP & Data
# - axios@1.14.0
# - recharts

# Total: 270+ packages (including peer dependencies)


# ═════════════════════════════════════════════════════════════════════════════
# FILES CREATED: 23
# ═════════════════════════════════════════════════════════════════════════════

# API Layer (3)
# - src/api/client.js
# - src/api/bookingApi.js
# - src/api/statusApi.js

# Components (5)
# - src/components/layout/Navbar.jsx
# - src/components/layout/Layout.jsx
# - src/components/ui/StatusBadge.jsx
# - src/components/ui/LoadingSpinner.jsx
# - src/components/ui/ErrorMessage.jsx

# Pages (4)
# - src/pages/BookTicket.jsx
# - src/pages/PNRStatus.jsx
# - src/pages/TrainChart.jsx
# - src/pages/BookingHistory.jsx

# Hooks (2)
# - src/hooks/useAvailability.js
# - src/hooks/useBookingHistory.js

# Utils (1)
# - src/utils/formatters.js

# Core (3)
# - src/App.jsx
# - src/main.jsx
# - src/index.css

# Config (3)
# - vite.config.js
# - tailwind.config.js
# - postcss.config.js

# Documentation (2)
# - frontend/SETUP.md
# - ../PHASE_3_SCAFFOLDING_COMPLETE.md


# ═════════════════════════════════════════════════════════════════════════════
# END OF SCAFFOLDING
# ═════════════════════════════════════════════════════════════════════════════
# All files ready for Phase 3 implementation!
