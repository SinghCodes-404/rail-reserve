# 🚀 Running the Railway Reservation System Locally

## Quick Start (All-in-One)

If you want to get everything running quickly:

```bash
# Terminal 1: Build C++ engine
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/core
mkdir -p build
make

# Terminal 2: Start API server
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api
npm install
npm run dev

# Terminal 3: Start frontend
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm install
npm run dev

# Open in browser: http://localhost:5173
```

---

## 📝 Detailed Step-by-Step Guide

### Step 1: Build the C++ Engine

Open **Terminal 1** and run:

```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/core
mkdir -p build
make
```

**What this does:**
- Creates a `build/` directory
- Compiles C++ source files
- Generates `build/railway_engine` executable
- Creates `data/train_data.txt` for storage

**Expected output:**
```
Compiling Train.cpp...
Compiling Passenger.cpp...
Compiling main.cpp...
Linking railway_engine...
✓ Build complete!
Binary: build/railway_engine
```

**If it fails:**
```bash
# Check if Make is installed
which make

# Check if g++/clang++ is installed
g++ --version

# Try cleaning first
make clean
make
```

---

### Step 2: Start the API Server

Open **Terminal 2** and run:

```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api
npm install
npm run dev
```

**What this does:**
- Installs Node.js dependencies
- Starts Express server on port 3001
- Creates a bridge between frontend HTTP and C++ engine
- Listens for API requests

**Expected output:**
```
> railway-api@1.0.0 dev
> node index.js

🚀 Server running on http://localhost:3001
📡 C++ engine: ./build/railway_engine
🏥 Health check: GET http://localhost:3001/health
```

**If it fails:**
```bash
# Check if Node.js is installed
node --version
npm --version

# Check if port 3001 is free
lsof -i :3001

# If port is busy, kill the process
kill -9 <PID>

# Try installing dependencies again
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

### Step 3: Start the React Frontend

Open **Terminal 3** and run:

```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm install
npm run dev
```

**What this does:**
- Installs React dependencies
- Starts Vite dev server on port 5173
- Watches for file changes
- Proxies API calls to localhost:3001

**Expected output:**
```
  VITE v5.0.0  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

**If it fails:**
```bash
# Check if port 5173 is free
lsof -i :5173

# If busy, kill the process
kill -9 <PID>

# Try installing again
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

## ✅ Verify Everything is Running

### Check C++ Engine
```bash
# Terminal 1 output should show:
# Listening for API requests...
# Engine ready!
```

### Check API Server
```bash
# In any terminal:
curl http://localhost:3001/health

# Expected response:
# {"status":"ok","engine":"connected"}
```

### Check Frontend
```bash
# Should automatically open or visit:
# http://localhost:5173
```

---

## 🌐 Open the Application

Once all 3 are running, open your browser:

```
http://localhost:5173
```

You should see:
- 🏠 Railway logo at top
- 4 navigation links: Book | Status | Chart | History
- Blue booking form

---

## 🧪 Test Each Feature

### 1. Book a Ticket
1. Click on "Book Ticket" (or you're already on it)
2. Fill in:
   - **Name:** John Doe
   - **Age:** 35
   - **Gender:** Male
   - **Preference:** Lower Berth
3. Click "Book Ticket"
4. See PNR and status (e.g., "PNR 123456 - CONFIRMED")

### 2. Check PNR Status
1. Click "Check Status" in navbar
2. Enter the PNR (e.g., 123456)
3. Press Enter or click Search
4. See passenger details

### 3. View Train Chart
1. Click "Train Chart" in navbar
2. See occupancy bar chart
3. See tables below (Confirmed, RAC, Waitlist)
4. Click "Refresh" to update

### 4. View Booking History
1. Click "Booking History" in navbar
2. See all your bookings as cards
3. Each card shows live status
4. Try clicking "View PNR" to search that specific ticket

---

## 📊 Monitor the Terminals

### Terminal 1 (C++ Engine)
```
[C++ Engine Running]
Ready for requests...
Booking: John Doe (Age 35)
Assignment: Berth 1 (LOWER)
PNR: 123456
```

### Terminal 2 (API Server)
```
POST /api/booking/book 201
Request: {name: "John Doe", age: 35, gender: "M", preference: "LOWER"}
Response: {pnr: "123456", status: "CONFIRMED", berthNumber: 1}

GET /api/status/summary 200
Response: {availableBerths: 99, confirmedCount: 1, ...}
```

### Terminal 3 (Frontend)
```
[Vite Dev Server Running]
Local: http://localhost:5173/
Requests: GET http://localhost:5173:5173/api/booking/book (proxied to 3001)
HMR: Hot Module Replacement ready
```

---

## 🔗 Data Flow During Booking

```
1. Browser (React)
   ↓ User fills form, clicks "Book Ticket"
   ↓ POST http://localhost:5173/api/booking/book
   
2. Vite Proxy
   ↓ Forwards to http://localhost:3001/api/booking/book
   
3. API Server (Node.js)
   ↓ Validates request
   ↓ Sends to C++ engine via stdin
   
4. C++ Engine
   ↓ Finds available berth
   ↓ Assigns berth
   ↓ Returns PNR and status
   
5. API Server
   ↓ Formats response
   ↓ Sends back to frontend
   
6. Frontend (React)
   ↓ Displays result card
   ↓ Saves to localStorage
   ↓ Updates UI
```

---

## 💾 Data Persistence

- **Bookings:** Stored in `core/data/train_data.txt`
- **Frontend History:** Stored in browser localStorage
- **Synchronization:** Frontend syncs with API every 10 seconds (Navbar counter)

To view all bookings:
```bash
cat /mnt/extra_linux_space/Linux\ codes/projects/railway/core/data/train_data.txt
```

To reset data:
```bash
# Delete the data file
rm /mnt/extra_linux_space/Linux\ codes/projects/railway/core/data/train_data.txt

# Restart API server (it will recreate empty data file)
# Terminal 2: Ctrl+C and npm run dev
```

---

## 🐛 Troubleshooting

### Issue: "Command not found: make"
**Solution:** Install build tools
```bash
# macOS
brew install make

# Ubuntu/Debian
sudo apt-get install build-essential

# Fedora/RHEL
sudo yum install gcc-c++ make
```

### Issue: "Port 3001 already in use"
**Solution:** Find and kill the process
```bash
lsof -i :3001
kill -9 <PID>
```

### Issue: "Cannot find module" (Node.js error)
**Solution:** Reinstall dependencies
```bash
cd api  # or frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Issue: "C++ engine failed to compile"
**Solution:** Check compiler version
```bash
g++ --version
# Should be C++17 or higher

# If too old:
# macOS: brew install gcc
# Ubuntu: sudo apt-get install g++-10
```

### Issue: "Browser shows blank page"
**Solution:** Check console and Vite server
```bash
# Terminal 3 should show no errors
# Press Ctrl+Shift+I in browser to see dev tools
# Check for API errors (should see requests to localhost:3001)
```

### Issue: "API returns 'Engine not connected'"
**Solution:** Restart API server
```bash
# Terminal 2:
Ctrl+C
npm run dev
```

---

## 📱 Useful URLs During Development

- **Frontend:** http://localhost:5173
- **API Health:** http://localhost:3001/health
- **Book Endpoint:** POST http://localhost:3001/api/booking/book
- **Status Endpoint:** GET http://localhost:3001/api/status/status/:pnr

---

## 🔍 View Logs

### C++ Engine Logs
```bash
# Check what the engine is doing
tail -f /mnt/extra_linux_space/Linux\ codes/projects/railway/core/data/train_data.txt
```

### API Server Logs
```bash
# Already visible in Terminal 2
# Shows requests/responses in real-time
```

### Frontend Logs
```bash
# Open browser dev tools: F12 or Cmd+Opt+I
# Console tab shows all React logs
# Network tab shows all API calls
```

---

## ⚡ Quick Commands Reference

```bash
# Build C++ engine
cd core && make && cd ..

# Start API (from api folder)
npm run dev

# Start frontend (from frontend folder)
npm run dev

# Clean and rebuild C++
cd core && make clean && make && cd ..

# Run API tests
cd api && npm test && cd ..

# Run frontend tests (if available)
cd frontend && npm test && cd ..

# Kill all processes (if something goes wrong)
pkill -f "railway_engine"
pkill -f "node index.js"
```

---

## 🎯 Your First Test Scenario

Follow this to verify everything works:

1. **Terminal 1:** Build C++
   ```bash
   cd core && make
   ```

2. **Terminal 2:** Start API
   ```bash
   cd api && npm run dev
   ```

3. **Terminal 3:** Start Frontend
   ```bash
   cd frontend && npm run dev
   ```

4. **Browser:** Open http://localhost:5173

5. **Fill form:**
   - Name: Alice
   - Age: 28
   - Gender: Female
   - Preference: Lower

6. **Click Book**
   - Should see PNR (e.g., 654321)
   - Should see "CONFIRMED"
   - Should see "Berth 2 (LOWER)"

7. **Go to Status page**
   - Enter PNR: 654321
   - Should see Alice's details

8. **Go to History page**
   - Should see the booking you just made

9. **Go to Chart page**
   - Should see Alice in the Confirmed table

10. **Cancel the booking**
    - Go to Status page
    - Search PNR 654321
    - Click "Cancel Ticket"
    - Confirm cancellation

**If all 10 steps work → System is running perfectly!** ✅

---

## 📞 Getting Help

If something doesn't work:

1. Check the relevant README:
   - `core/` folder for C++ issues
   - `api/` folder for API issues
   - `frontend/` folder for React issues

2. Check terminal output for error messages

3. Look at browser console (F12) for frontend errors

4. Check if ports are available (5173, 3001)

5. Try restarting all three components

---

## 🎊 Success Indicators

When everything is working correctly, you'll see:

✅ **Terminal 1:** C++ engine compiled without errors
✅ **Terminal 2:** API server on http://localhost:3001
✅ **Terminal 3:** Vite dev server on http://localhost:5173
✅ **Browser:** Railway app loads with all 4 pages
✅ **Booking:** Can book tickets and get PNR
✅ **Search:** Can search PNR and see details
✅ **Chart:** Can view train occupancy
✅ **History:** Can see booking history

**All 8 ✅ = System is fully operational!**

---

**Now go run it and enjoy seeing your full-stack system in action!** 🚀
