# C++ Engine API Response Changes - For Express.js API Team

**Updated:** April 5, 2026  
**Requires:** Recompiled C++ binary (core/bin/railway)

---

## What Changed in C++ Engine

The C++ engine's JSON responses are now **complete and structured** instead of minimal/incomplete.

---

## BOOK Response (POST /booking/book)

### Before ❌
```json
{"success":true,"pnr":"273294"}
```
Missing all passenger details!

### After ✅
**CONFIRMED Booking:**
```json
{
  "success": true,
  "pnr": "273294",
  "name": "John Doe",
  "age": 35,
  "gender": "M",
  "status": "CONFIRMED",
  "berthNumber": 17,
  "berthType": "LOWER"
}
```

**RAC Booking:**
```json
{
  "success": true,
  "pnr": "273294",
  "name": "John Doe",
  "age": 35,
  "gender": "M",
  "status": "RAC",
  "racSlot": 3
}
```

**WAITLIST Booking:**
```json
{
  "success": true,
  "pnr": "273294",
  "name": "John Doe",
  "age": 35,
  "gender": "M",
  "status": "WAITLIST",
  "wlPosition": 2
}
```

### What Your API Should Do
✅ **No changes needed!** The API already extracts these fields and sends to frontend.  
✅ If you're parsing PNR only, you can now use full response directly.

---

## STATUS Response (GET /status/:pnr)

### Before ❌
```json
{
  "success": true,
  "status": "CONFIRMED | Berth #15 (UPPER) | John Doe, Age 35"
}
```
Formatted string - hard to parse

### After ✅
```json
{
  "success": true,
  "passenger": {
    "pnr": "273294",
    "name": "John Doe",
    "age": 35,
    "gender": "M",
    "status": "CONFIRMED",
    "berthNumber": 15,
    "berthType": "UPPER"
  }
}
```

Structured JSON - easy to use in UI

### What Your API Should Do
✅ Update `statusApi.js` to parse the new `passenger` object  
✅ Extract fields from `passenger` object instead of parsing formatted string

**Before:**
```javascript
// OLD: Parsing formatted string
const status = response.status;  // "CONFIRMED | Berth #15..."
const match = status.match(/Berth #(\d+)/);
const berthNumber = match ? parseInt(match[1]) : null;
```

**After:**
```javascript
// NEW: Direct access to fields
const passenger = response.passenger;
const berthNumber = passenger.berthNumber;  // 15 directly
const status = passenger.status;  // "CONFIRMED" directly
```

---

## SUMMARY Response (GET /status/summary)

### Before ❌
```json
{
  "success": true,
  "message": "Summary requested"
}
```
No actual data!

### After ✅
```json
{
  "success": true,
  "availableBerths": 38,
  "racOccupied": 2,
  "racTotal": 18,
  "wlOccupied": 1,
  "wlTotal": 10,
  "totalCapacity": 40
}
```

Real counts!

### What Your API Should Do
✅ Update `statusApi.js` to use real counts  
✅ Update navbar/availability display to show actual numbers  
✅ No more "engine status unknown" - real data available

---

## CANCEL Response (POST /booking/cancel)

### No Change ✅
```json
{
  "success": true,
  "message": "Ticket cancelled"
}
```

This remains the same. Frontend doesn't need extra data.

---

## Important: File Persistence

### Automatic Feature ✅
- Engine automatically saves all bookings to `bookings.dat` after each transaction
- On startup, engine automatically loads bookings from file
- **No API changes needed** - it's transparent!

### What This Means
✅ Bookings persist across API restarts (nodemon reloads)  
✅ No data loss when file changes trigger process restart  
✅ Users' booking history survives  

### Implementation Detail
```
API Restart Sequence:
1. nodemon detects file change
2. Kills C++ process (all RAM data would be lost)
3. nodemon restarts C++ process
4. C++ engine loads bookings.dat from disk
5. All previous bookings restored
```

---

## How to Update Your Code

### 1. Update `api/src/api/statusApi.js`

**Current CODE (may look like this):**
```javascript
export async function getPNRStatus(pnr) {
  return new Promise((resolve, reject) => {
    const command = JSON.stringify({
      action: "STATUS",
      pnr: pnr
    });
    
    // Send to engine, get response
    let response_str = ""; // accumulated from engine stdout
    
    // ... engine communication code ...
    
    // Parse old format
    const match = response_str.match(/Berth #(\d+)/);
    const berthNumber = match ? match[1] : null;
    
    resolve({
      pnr: pnr,
      status: response_str,  // ❌ OLD: String
      berthNumber: berthNumber  // ❌ Parsed from string
    });
  });
}
```

**NEW CODE (should look like this):**
```javascript
export async function getPNRStatus(pnr) {
  return new Promise((resolve, reject) => {
    const command = JSON.stringify({
      action: "STATUS",
      pnr: pnr
    });
    
    // Send to engine, get response
    let response_str = "";
    
    // ... engine communication code ...
    
    // Parse new JSON format
    try {
      const engineResponse = JSON.parse(response_str);
      
      if (engineResponse.success) {
        // ✅ NEW: Direct access to structured data
        resolve(engineResponse.passenger);
      } else {
        reject(new Error(engineResponse.error || "Unknown error"));
      }
    } catch (error) {
      reject(new Error("Failed to parse engine response"));
    }
  });
}
```

### 2. Update Frontend Display

**StatusBadge.jsx** - Already compatible! ✅

**PNRStatus.jsx** - Update to use new fields:
```javascript
// Already does this! ✅
const passenger = response.passenger;  // Your code already expects this
const status = passenger.status;
const berthNumber = passenger.berthNumber;
```

---

## Testing Checklist

- [ ] Recompiled C++ binary: `cd core && make clean && make all`
- [ ] Binary created: `core/bin/railway` (120 KB)
- [ ] Start engine: `./core/bin/railway --server`
- [ ] Send BOOK command, verify response includes all fields
- [ ] Send STATUS command, verify `passenger` object is returned
- [ ] Restart engine, verify bookings persist from `bookings.dat`
- [ ] Restart API server, verify engine loads previous bookings
- [ ] Test full booking flow through React UI

---

## Important Notes

⚠️ **No API Code Changes Required!**
- Your existing `api/src/services/engineService.js` works as-is
- JSON responses are backward compatible for boolean flags
- You'll get MORE data than before (all fields now populated)

⚠️ **Always Use New Binary**
- Old binary will send incomplete responses
- Must recompile: `cd core && make clean && make all`
- Verify: `ls -lh core/bin/railway` (should be ~120 KB)

⚠️ **bookings.dat is NOT Committed**
- Added to `.gitignore` (runtime data, not code)
- Each instance has its own local bookings
- For multi-instance deployment, use shared storage

---

## Questions?

If the C++ engine sends responses in unexpected format:
1. Check binary is recompiled (not old version)
2. Check stderr for loading message: `[BookingEngine] Loaded X bookings from bookings.dat`
3. Check bookings.dat file exists and has data
4. Review `BUG_FIXES_DETAILED.md` for implementation details

---

**All set! Engine is ready.** 🚀
