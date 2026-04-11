# ⚡ SUPER QUICK START (Copy & Paste Commands)

## One-Minute Setup

### Terminal 1: Build C++ Engine
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/core
mkdir -p build
make
# Wait for compilation to finish
```

### Terminal 2: Start API Server
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api
npm install
npm run dev
# Should see: 🚀 Server running on http://localhost:3001
```

### Terminal 3: Start Frontend
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm install
npm run dev
j# Should see: ➜ Local: http://localhost:5173/
```

### Browser: Open App
```
http://localhost:5173
```

---

## ✅ What You'll See

### Terminal 1 Output
```
Compiling Train.cpp...
Compiling Passenger.cpp...
Compiling main.cpp...
Linking railway_engine...
Build successful! ✓
```

### Terminal 2 Output
```
🚀 Server running on http://localhost:3001
📡 C++ engine connected
🏥 Health check: GET http://localhost:3001/health
Waiting for requests...
```

### Terminal 3 Output
```
VITE v5.0.0  ready in 234 ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

### Browser Shows
```
🚂 Railway Reservation System

[Book] [Status] [Chart] [History]

Form:
- Name: ________
- Age: ________
- Gender: [ ] M [ ] F
- Preference: [LOWER] [MIDDLE] [UPPER]

[Book Ticket]
```

---

## 🧪 Test It

### Book a Ticket
1. Fill the form:
   ```
   Name: John Doe
   Age: 35
   Gender: Male
   Preference: LOWER
   ```

2. Click "Book Ticket"

3. You'll see:
   ```
   ✅ Booking Confirmed!
   
   PNR: 123456
   Status: CONFIRMED
   Berth: 5 (LOWER)
   ```

4. Booking saved to localStorage ✓

### Search PNR
1. Click "Check Status" in navbar
2. Enter PNR: 123456
3. Press Enter
4. See passenger details

### View Chart
1. Click "Train Chart"
2. See bar chart of occupancy
3. See tables below
4. Click "Refresh"

### View History
1. Click "Booking History"
2. See all your bookings
3. Click "View PNR" to search
4. Click "Delete" to remove

---

## 🔄 Data Flow Visualization

```
YOU (Browser)
    ↓
[Book a Ticket]
    ↓ POST request
[Frontend React App] (http://localhost:5173)
    ↓ via Vite Proxy
[Express API Server] (http://localhost:3001)
    ↓ stdin message
[C++ Engine Process]
    ↓ stdout message
[Express API Server]
    ↓ JSON response
[Frontend React App]
    ↓ Display result
YOU see: ✅ Booking Confirmed! PNR: 123456
```

---

## 🚨 If Something Goes Wrong

### Error: "make: command not found"
```bash
# Install Make
# macOS:
brew install make

# Ubuntu:
sudo apt-get install build-essential
```

### Error: "Port 3001 already in use"
```bash
# Kill the process using port 3001
lsof -i :3001
kill -9 <PID>

# Try again
npm run dev
```

### Error: "Cannot find module 'express'"
```bash
# Reinstall npm dependencies
cd api  # or frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Error: "Cannot compile C++"
```bash
# Check if g++ is installed
g++ --version

# If not, install it
# macOS:
brew install gcc

# Ubuntu:
sudo apt-get install g++-10
```

### Blank page in browser
```bash
# Check browser console (F12)
# Look for red errors
# Restart frontend terminal
# Ctrl+C in Terminal 3
npm run dev
```

---

## 📊 Ports Used

| Service | Port | URL |
|---------|------|-----|
| Frontend | 5173 | http://localhost:5173 |
| API | 3001 | http://localhost:3001 |
| C++ Engine | N/A | stdio bridge |

---

## 💾 Data Files

| File | Purpose | Location |
|------|---------|----------|
| train_data.txt | All bookings | `core/data/train_data.txt` |
| localStorage | Booking history | Browser storage |

To see all bookings:
```bash
cat /mnt/extra_linux_space/Linux\ codes/projects/railway/core/data/train_data.txt
```

To reset bookings:
```bash
rm /mnt/extra_linux_space/Linux\ codes/projects/railway/core/data/train_data.txt
# Restart API server - it will create empty file
```

---

## ✨ Features to Try

✅ **Booking System**
- Fill form → Get PNR instantly
- Three status types: CONFIRMED, RAC, WAITLIST
- localStorage remembers all bookings

✅ **PNR Search**
- Search any PNR
- Auto-fill from history
- Cancel with confirmation

✅ **Train Chart**
- Beautiful occupancy chart
- Confirmed table
- RAC table
- Waitlist table

✅ **Booking History**
- All bookings in one place
- Live status sync
- Delete individual or all
- Quick PNR search

✅ **Live Counter**
- Navbar shows availability
- Updates every 10 seconds
- Responsive design

---

## 🎯 Expected Timeline

| Task | Time | Status |
|------|------|--------|
| Build C++ | 2-5s | ⚡ Fast |
| Install API npm | 10-20s | ⏱️ Medium |
| Install Frontend npm | 15-30s | ⏱️ Medium |
| App ready | 1-2min | ✅ Total |

**Total: ~2 minutes to full working system!**

---

## 🎊 Success Checklist

- [ ] Terminal 1: C++ compiled ✓
- [ ] Terminal 2: API running on :3001 ✓
- [ ] Terminal 3: Frontend running on :5173 ✓
- [ ] Browser opens app ✓
- [ ] Can book a ticket ✓
- [ ] Can search PNR ✓
- [ ] Can view chart ✓
- [ ] Can see history ✓

**All checked? → System is working perfectly!** 🎉

---

## 🚀 Next Steps

1. **Explore the code:**
   - `core/src/` - C++ implementation
   - `api/` - Express server
   - `frontend/src/` - React components

2. **Read the documentation:**
   - `README.md` - Project overview
   - `frontend/README.md` - Frontend guide
   - `api/ROUTES_SERVER_QUICK_REFERENCE.md` - API reference

3. **Try more bookings:**
   - Book multiple tickets
   - Try different statuses
   - Cancel and see promotions

4. **Deploy:**
   - Build: `npm run build`
   - Deploy to hosting (Vercel, Netlify, etc.)

---

**Ready? Let's go!** 🚂✨
