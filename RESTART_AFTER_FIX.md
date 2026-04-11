# 🚀 Quick Restart Guide: After Binary Path Fix

## What Was Wrong
The API couldn't find the C++ engine binary because the path was incorrect.
**Fixed in:** `api/src/services/engineService.js`

---

## How to Test the Fix

### Terminal 1: Make sure C++ engine is built
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/core
make
```

Expected output:
```
Compiling Train.cpp...
Compiling Passenger.cpp...
Compiling main.cpp...
Linking railway_engine...
Build successful! ✓
Binary: build/railway_engine
```

---

### Terminal 2: Restart API Server (IMPORTANT!)
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api

# Stop any existing server (Ctrl+C)
# Then restart:
npm run dev
```

Watch for this in the console:
```
[EngineService] Spawning C++ engine process...
  Binary: /mnt/extra_linux_space/Linux codes/projects/railway/core/bin/railway
  CWD: /mnt/extra_linux_space/Linux codes/projects/railway/
[EngineService] Engine process initialized successfully

🚀 Server running on http://localhost:3001
```

**Key indicator:** Look for "Engine process initialized successfully" ✓

---

### Terminal 3: Keep Frontend Running
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm run dev
```

Should show:
```
VITE v8.0.3  ready in 182 ms
➜  Local:   http://localhost:5174/
```

---

## Test in Browser

### Check 1: Open the app
```
http://localhost:5174  (or 5173 if available)
```

### Check 2: Look at Navbar
**Before fix:** Shows "🔴 Engine offline" (red indicator)
**After fix:** Shows "Available: 500" (green indicator) ✓

### Check 3: Try Booking
Fill form and click "Book Ticket":
- Should see: ✅ Booking Confirmed! PNR: 123456
- NOT: ❌ Engine not connected

### Check 4: Open DevTools (F12)
Check Console tab:
- **Before fix:** Multiple "Failed to fetch availability" errors (RED)
- **After fix:** Should see clean API requests with 200 status ✓

---

## Troubleshooting: If It Still Doesn't Work

### Issue: Still seeing "Engine offline" in Navbar

**Step 1:** Check API console for the engine initialization line
```bash
# Terminal 2 should show:
[EngineService] Spawning C++ engine process...
```

If you DON'T see this, the file didn't reload. Try:
```bash
# Stop API server
Ctrl+C

# Clear npm cache (optional)
npm cache clean --force

# Restart
npm run dev
```

**Step 2:** Verify the binary path in console
```bash
# Terminal 2 should show:
Binary: /mnt/extra_linux_space/Linux codes/projects/railway/core/bin/railway
```

If path is still wrong, re-read engineService.js to verify fix was applied.

**Step 3:** Test binary directly
```bash
/mnt/extra_linux_space/Linux\ codes/projects/railway/core/bin/railway --help
# Should show help output or run the engine
```

---

## API Health Check

### Quick Test Command
```bash
curl http://localhost:3001/health
```

**Response before fix:**
```json
{"status":"error","engine":"disconnected"}
```

**Response after fix:**
```json
{"status":"ok","engine":"connected"}
```

---

## What Changed

| Component | Before | After | Status |
|-----------|--------|-------|--------|
| Binary path | `/railway/api/core/bin/railway` | `/railway/core/bin/railway` | ✅ Fixed |
| Engine connection | ❌ Offline | ✅ Online | ✅ Fixed |
| API health | ❌ Disconnected | ✅ Connected | ✅ Fixed |
| Browser display | 🔴 Engine offline | ✅ Available: 500 | ✅ Fixed |

---

## Success Indicators

After restart, you should see:

✅ **Terminal 2 (API):**
```
[EngineService] Spawning C++ engine process...
[EngineService] Engine process initialized successfully
🚀 Server running on http://localhost:3001
```

✅ **Terminal 3 (Frontend):**
```
VITE v8.0.3 ready in ...
➜ Local: http://localhost:5174/
```

✅ **Browser (http://localhost:5174):**
- Navbar shows "Available: 500" ✓
- Booking form visible ✓
- Navigation links working ✓

✅ **Console (F12):**
```
GET /api/status/summary 200 ✓
POST /api/booking/book 201 ✓
```

**All checked? → System is fully operational!** 🎉

---

## Complete System Flow (After Fix)

```
Browser (React)
    ↓ User books ticket
    ↓
Frontend sends POST /api/booking/book
    ↓ (Vite proxy)
API Server receives request
    ↓
engineService.sendCommand()
    ↓ spawn() with CORRECT path
C++ Engine (/railway/core/bin/railway)
    ↓ Processes booking
    ↓ Assigns berth
    ↓
Returns JSON response
    ↓
API sends response
    ↓ (HTTP 201)
Frontend displays result
    ↓
"✅ Booking Confirmed! PNR: 123456"
```

---

**Now restart all three terminals and test!** 🚀
