# Phase 2: Backend Improvements — Change Log

**Date:** 2026-04-11  
**Status:** Complete & Verified  
**Build:** 0 errors, 0 warnings (`-Wall -Wextra`)

---

## What Was Fixed

### 2A — Freed Berth Correctly Reused on RAC Promotion
**File:** `core/src/booking_engine.cpp` (~line 224)

When a confirmed passenger cancelled, the code called `confirmedList->assignBerth(*racPassenger)` which searched for *any* available berth, potentially assigning a different berth than the one just freed. An overloaded `assignBerth(int berthNumber, Passenger&)` already existed but was unused.

**Fix:** Changed to `confirmedList->assignBerth(releasedBerthNumber, *racPassenger)` and explicitly sets `racPassenger->berthNumber = releasedBerthNumber`. The freed berth is now always the one given to the promoted RAC passenger.

---

### 2B — Senior/Female Preference No Longer Overwritten
**File:** `core/src/booking_engine.cpp` (~line 88)

Priority passengers (age ≥ 60 or female) had their `preference` field unconditionally overwritten to `"LOWER"`, losing the user's original choice forever.

**Fix:** Now tries LOWER first. If LOWER is available → assign and return early. If LOWER is unavailable → restore the original preference and fall through to the normal assignment path (which tries stated preference, then any available berth). The preference field is no longer permanently mutated.

```cpp
// New logic:
std::string originalPreference = passenger->preference;
passenger->preference = "LOWER";
Berth* assigned = confirmedList->assignBerth(*passenger);
if (assigned) { return pnr; }  // got LOWER
passenger->preference = originalPreference;  // restore, try stated preference next
```

---

### 2C — SIDE_LOWER Berths (33-40) Excluded from Confirmed Assignment
**Files:** `core/src/confirmed_list.cpp`, `core/include/confirmed_list.h`

Berths 33-40 are typed `SIDE_LOWER` in the DLL — they represent RAC slots, not regular confirmed berths. Previously, `findFirstAvailable()` and `findBerthByPreference()` could assign them as confirmed berths, giving a phantom capacity of 40 when the real confirmed capacity is 32.

**Fix:**
- Both search methods now `continue` past any `SIDE_LOWER` node
- Added `confirmedCapacity` field (int, initialized in constructor by counting non-SIDE_LOWER berths = 32)
- `getAvailableCount()` now returns `confirmedCapacity - occupiedBerths` (not `totalBerths - occupiedBerths`)
- `getTotalBerths()` now returns `confirmedCapacity` (32) for API/SUMMARY reporting
- Added `getRawTotalBerths()` (returns 40) used only by CHART handler for iterating all physical berths
- CHART handler updated to skip SIDE_LOWER berths in the confirmed section
- `BookingEngine` getters updated accordingly

**Result:** SUMMARY now correctly reports `totalCapacity: 32`. The 33rd booking goes to RAC, not berth #33.

---

### 2D — CSV Persistence Handles Commas in Names
**File:** `core/src/booking_engine.cpp` (`saveToFile`, `loadFromFile`)

Names containing commas (e.g. `"Kumar, Rajesh"`) broke CSV parsing on reload because `getline(iss, name, ',')` would stop at the comma mid-name.

**Fix:** 
- `saveToFile()`: Name field is now written double-quoted: `"Kumar, Rajesh"`
- `loadFromFile()`: Name parsing detects a leading `"` and uses `getline(..., '"')` to read until the closing quote, then consumes the following comma

```cpp
// saveToFile: quoted name
file << p->pnr << ",\"" << p->name << "\"," << ...

// loadFromFile: handle quoted or unquoted
if (iss.peek() == '"') {
    iss.get();                          // consume opening "
    std::getline(iss, name, '"');       // read until closing "
    iss.get();                          // consume the comma after "
} else {
    std::getline(iss, name, ',');
}
```

**Verified:** `"Kumar, Rajesh"` survives a full save → restart → load → STATUS query cycle.

---

### 2E — CANCEL Response Now Includes Promotion Details
**Files:** `core/include/booking_engine.h`, `core/src/booking_engine.cpp`, `core/main.cpp`

The CANCEL JSON response was `{"success":true,"message":"Ticket cancelled"}`. The Node.js API controller at `bookingController.js:262` already expected a `promotions` array but received nothing.

**Fix:**
- Added `struct PromotionRecord { pnr, fromStatus, toStatus, berthNumber, racSlot }` to `BookingEngine`
- Added `std::vector<PromotionRecord> lastPromotions` member, cleared at the start of each `cancelTicket()` call
- Each of the 3 promotion events now records an entry:
  1. RAC → CONFIRMED (records berthNumber, racSlot=-1)
  2. WAITLIST → RAC (records racSlot, berthNumber=-1) — in both the "RAC was promoted" and "RAC was empty" branches
- Added `getLastPromotions()` getter
- CANCEL handler in `main.cpp` builds the JSON `promotions` array from `getLastPromotions()`

**Response example:**
```json
{
  "success": true,
  "message": "Ticket cancelled",
  "promotions": [
    {"pnr": "260284", "fromStatus": "RAC", "toStatus": "CONFIRMED", "berthNumber": 1},
    {"pnr": "611334", "fromStatus": "WAITLIST", "toStatus": "RAC", "racSlot": 0}
  ]
}
```

---

### Bonus Fix — `std::cout` in `WaitlistManager::enqueue()` Corrupted Server Protocol
**File:** `core/src/waitlist_manager.cpp` (line 146)

`enqueue()` used `std::cout` for its log message. In `--server` mode, stdout is the JSON protocol channel. This `cout` line was being written to stdout before the BOOK JSON response, causing the API to receive a malformed first line and fail to parse the booking result for any WL passenger.

**Fix:** Changed `std::cout` → `std::cerr`. All operational logging now goes to stderr only.

---

## Verification Results

| Test | Result |
|------|--------|
| 33rd booking goes to RAC (not berth 33) | ✅ |
| SUMMARY reports `totalCapacity: 32` | ✅ |
| Cancel C1 → 2 promotions (RAC→CONFIRMED, WL→RAC) | ✅ |
| Freed berth #1 given to promoted R1 | ✅ |
| WL passenger booking doesn't corrupt JSON protocol | ✅ |
| CSV round-trip with `"Kumar, Rajesh"` | ✅ |
| Senior pref=UPPER → tries LOWER first, falls back correctly | ✅ |
| Build: 0 errors, 0 warnings | ✅ |

---

## Context for Future Reference

- `confirmedCapacity = 32` (berths 1-8, 9-16, 17-24, 25-32). Berths 33-40 are SIDE_LOWER (RAC slots) and are physically in the DLL but never assigned as confirmed.
- `getTotalBerths()` = 32 (confirmed capacity). `getRawTotalBerths()` = 40 (physical count, used only by CHART iterator).
- `lastPromotions` on `BookingEngine` is populated during `cancelTicket()` and safe to read immediately after. It is **not** thread-safe but the single-process architecture means this is fine.
- The `PromotionRecord` struct is defined inside `BookingEngine` in the **private** section of the header (it's logically internal). `getLastPromotions()` is public.
- The CANCEL handler in `main.cpp` reads promotions and embeds them inline — no separate API call needed.
