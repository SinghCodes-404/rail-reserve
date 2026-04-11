# 🚀 RESTART & TEST - Quick Setup After Bug Fixes

**Date:** April 5, 2026  
**Status:** ✅ All fixes compiled and ready

---

## ⚠️ IMPORTANT: Use New Binary

The C++ binary has been **rebuilt with all fixes**.  
Location: `/mnt/extra_linux_space/Linux codes/projects/railway/core/bin/railway`  
Size: 120 KB (was 106 KB before)

---

## Quick Start (3 Terminals)

### Terminal 1: Start C++ Engine (in --server mode)

```bash
cd '/mnt/extra_linux_space/Linux codes/projects/railway/core'
./bin/railway --server

# You should see:
# [BookingEngine] No saved bookings file found: bookings.dat (first run)
# [BookingEngine] Listening for commands on stdin...
```

✅ **Success indicators:**
- Engine is listening for JSON commands
- No errors or crashes
- Ready to accept bookings

### Terminal 2: Start Express API Server

```bash
cd '/mnt/extra_linux_space/Linux codes/projects/railway/api'
npm run dev

# You should see:
# 🚀 Server running on http://localhost:3001
# [EngineService] Engine process spawned successfully
# [EngineService] Engine initialized
```

✅ **Success indicators:**
- API server on port 3001
- Engine process connected
- Ready to receive HTTP requests

### Terminal 3: Start Vite Frontend

```bash
cd '/mnt/extra_linux_space/Linux codes/projects/railway/frontend'
npm run dev

# You should see:
# ➜  Local:   http://localhost:5173/
# ➜  ready in XXX ms
```

✅ **Success indicators:**
- Frontend on port 5173
- React dev server ready
- Ready for browser access

---

## Test in Browser

### Open http://localhost:5173

#### Test 1: Book a Ticket
1. Fill form: Name, Age, Gender, Preference
2. Click "Book Ticket"
3. **VERIFY: Response shows:**
   - ✅ PNR number
   - ✅ Passenger name (not showing before!)
   - ✅ Berth number or RAC/WL position (not showing before!)
   - ✅ Status badge (CONFIRMED/RAC/WAITLIST)

#### Test 2: Restart API
1. Go to Terminal 2
2. Press `Ctrl+C` (kill API)
3. Wait 2 seconds
4. Run `npm run dev` again to restart

**VERIFY: Bookings persist!**
- ✅ Go to "Booking History" page
- ✅ Previous bookings should still be there
- ✅ PNRs from before restart visible

#### Test 3: Search PNR
1. Click "Check Status"
2. Enter a PNR from your bookings
3. **VERIFY: Shows complete passenger info**
   - ✅ Name, Age, Gender
   - ✅ Exact berth number / RAC slot / WL position
   - ✅ Status with all details

#### Test 4: View Chart
1. Click "Train Chart"
2. **VERIFY: Shows actual occupancy**
   - ✅ Available berths count is accurate
   - ✅ Confirmed table shows booked tickets
   - ✅ RAC/Waitlist sections show bookings from before restart

---

## Check Logs

### C++ Engine Logs (Terminal 1)
```bash
# You should see messages like:
[BookingEngine] Saved 3 bookings to bookings.dat  # After each booking
[BookingEngine] Loaded 3 bookings from bookings.dat  # On restart
[PNRRegistry] Registered John with PNR: 273294 (Total: 1)
[BookingEngine] Destructor: Engine cleaned
```

### API Logs (Terminal 2)
```bash
# You should see messages like:
POST /booking/book 200 - 15ms  # Booking created
GET /status/273294 200 - 5ms  # Status checked
```

### Browser Console (F12)
```javascript
// Should NOT see red errors about missing fields
// Should see full booking objects logged
```

---

## Verify Persistence

### Check bookings.dat file
```bash
# In Terminal 3 or new terminal:
cat '/mnt/extra_linux_space/Linux codes/projects/railway/core/bookings.dat'

# You should see CSV format:
# pnr,name,age,gender,preference,status,berthNumber,racSlot,wlPosition
# 273294,John,35,M,LOWER,CONFIRMED,17,-1,-1
# 266832,Alice,28,F,MIDDLE,RAC,-1,3,-1
```

✅ **This proves bookings are being saved!**

---

## What's Fixed

### Before ❌
- BOOK response: Only `{"success":true,"pnr":"123456"}`
- No passenger details returned
- Bookings lost on API restart
- All "Loading..." spinners in UI

### After ✅
- BOOK response: Includes name, age, gender, status, berth info
- Complete passenger data immediately available
- Bookings persist across API restart
- UI shows instant confirmation with full details

---

## If Something Goes Wrong

### Error: "Engine process died"

```bash
# Check C++ binary exists
ls -lh '/mnt/extra_linux_space/Linux codes/projects/railway/core/bin/railway'

# Should be 120 KB, executable
# If not, recompile:
cd core && make clean && make all
```

### Error: "Cannot parse JSON from engine"

```bash
# Check Terminal 1 (C++ engine)
# Look for compilation errors in logs
# Recompile if needed:
cd core && make clean && make all
```

### Error: "bookings.dat not found" (expected on first run)

```bash
# This is NORMAL on first run!
# Engine will create it after first booking
# No action needed
```

### Error: "Port 3001 already in use"

```bash
# Kill previous API process
lsof -i :3001
kill -9 <PID>

# Or change port in api/.env or package.json
```

### Error: "Port 5173 already in use"

```bash
# Kill previous Vite process
lsof -i :5173
kill -9 <PID>

# Or frontend will auto-assign new port (shown in terminal)
```

---

## Performance Check

### Test: Book 5 Tickets in Rapid Succession
```
Booking 1: Confirmed - Berth 5
Booking 2: Confirmed - Berth 10
Booking 3: Confirmed - Berth 15
Booking 4: RAC - Slot 1
Booking 5: Waitlist - Position 1
```

✅ **All should succeed with correct response data**  
✅ **All should appear in Booking History after restart**

---

## Deployment Checklist

Before deploying to production:

- [ ] C++ binary recompiled: `make clean && make all`
- [ ] Binary size: 120 KB (check: `ls -lh core/bin/railway`)
- [ ] Test booking creates JSON with all fields
- [ ] Test persistence across API restart
- [ ] Test STATUS endpoint returns structured JSON
- [ ] Check .gitignore includes `bookings.dat`
- [ ] Check localStorage still works for browser history
- [ ] All 4 pages load without errors
- [ ] Navbar shows real availability counts
- [ ] Booking History shows persisted bookings

---

## File Locations

| Component | Location |
|-----------|----------|
| C++ Binary | `core/bin/railway` (120 KB) |
| Bookings Data | `core/bookings.dat` (created on first booking) |
| Express API | `api/src/services/engineService.js` |
| Frontend | `frontend/src/` |
| Documentation | Root folder: `BUG_FIXES_*.md` |

---

## Next Steps

1. ✅ **Start all 3 servers** (use 3 terminals above)
2. ✅ **Book a ticket** → Verify response shows all details
3. ✅ **Restart API** → Verify bookings persist
4. ✅ **Check logs** → Verify bookings.dat is being used
5. ✅ **Ready for production!** 🚀

---

**All systems ready. Enjoy the new reliable railway reservation engine!** 🚂✨
