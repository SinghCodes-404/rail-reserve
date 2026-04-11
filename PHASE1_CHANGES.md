# Phase 1: Critical C++ Bug Fixes — Change Log

**Date:** 2026-04-11  
**Status:** Complete & Verified  
**Build:** 0 errors, 0 warnings (`-Wall -Wextra`)

---

## What Was Fixed

### 1A — RAC Cancellation was Completely Broken
**Files:** `core/include/rac_manager.h`, `core/src/rac_manager.cpp`, `core/src/booking_engine.cpp`

The `cancelTicket()` function for RAC passengers was logging "RAC passenger removed" but **never actually removing the passenger from the circular queue**. Ghost entries remained, counts were never decremented.

**Fix:** Added `bool RACManager::removeBySlot(int slot)` method:
- Finds the target slot in circular order (iterates `count` elements from `front`)
- Shifts subsequent entries one position forward to fill the gap
- Adjusts `rear` and decrements `count`
- Re-assigns `racSlot` on all remaining passengers

In `booking_engine.cpp` (~line 262), replaced the fake log with: `racManager->removeBySlot(passenger->racSlot)`

---

### 1B — Waitlist Cancellation was Completely Broken
**Files:** `core/include/waitlist_manager.h`, `core/src/waitlist_manager.cpp`, `core/src/booking_engine.cpp`

Same issue as RAC — `cancelTicket()` for WL passengers only called `updateWLPositions()` (which renumbers existing entries) but **never removed the passenger from the array**. Count was never decremented.

**Fix:** Added `bool WaitlistManager::removeByPosition(int position)` method:
- Shifts elements after `position` forward by one (reuses `shiftElementsForward` pattern)
- Clears last slot, decrements `count` and `rear`
- Calls `updateWLPositions()` to renumber

In `booking_engine.cpp` (~line 300), replaced the fake logic with: `waitlistManager->removeByPosition(passenger->wlPosition)`

---

### 1C — Dangling Pointer Risk from Vector Reallocation
**Files:** `core/include/booking_engine.h`, `core/src/booking_engine.cpp`

`passengerStore` was `std::vector<Passenger>`. When a `vector` grows past capacity, it reallocates and copies all elements to new memory, **invalidating every pointer** held by ConfirmedList, RACManager, WaitlistManager, and PNRRegistry. The existing `reserve(100)` only deferred the crash.

**Fix:** Changed to `std::deque<Passenger>`. Unlike `vector`, `deque` guarantees that `push_back()` does **not** invalidate existing references/pointers. Removed the `reserve(100)` call (deque doesn't support it). Changed `#include <vector>` to `#include <deque>`.

---

### 1D — SUMMARY Endpoint Returned Hardcoded Zeros
**Files:** `core/include/booking_engine.h`, `core/src/booking_engine.cpp`, `core/main.cpp`

The SUMMARY action handler in `main.cpp` hardcoded `availableBerths = 40`, `racOccupied = 0`, `wlOccupied = 0`. The `/api/status/summary` frontend endpoint was completely useless.

**Fix:** Added 9 getter methods to `BookingEngine`:
```cpp
int getAvailableBerths()  → confirmedList->getAvailableCount()
int getTotalBerths()       → confirmedList->getTotalBerths()
int getRACCount()          → racManager->getCount()
int getRACCapacity()       → racManager->getCapacity()
int getWLCount()           → waitlistManager->getCount()
int getWLCapacity()        → waitlistManager->getCapacity()
ConfirmedList* getConfirmedList()
RACManager* getRACManager()
WaitlistManager* getWaitlistManager()
```
The last three expose internal managers for the CHART handler.

---

### 1E — CHART Action Was Completely Missing from JSON Server
**Files:** `core/main.cpp`

The comment in `main.cpp` claimed CHART was supported, but there was **no `else if (cmd.action == "CHART")` handler**. The API's `getChart()` call was falling through to "Unknown action".

**Fix:** Added a full CHART handler that:
- Iterates berths 1..totalBerths, derives type from berth number, includes occupant info
- Iterates all RAC slots (scans for non-null entries)
- Iterates WL passengers 0..count-1

**Response format:**
```json
{
  "success": true,
  "confirmed": [{"berthNumber":1,"berthType":"LOWER","occupied":true,"pnr":"...","name":"...","age":30,"gender":"M"}, ...],
  "rac": [{"racSlot":0,"pnr":"...","name":"...","age":30,"gender":"M"}, ...],
  "waitlist": [{"wlPosition":1,"pnr":"...","name":"...","age":35,"gender":"M"}, ...],
  "stats": {"confirmedOccupied":5,"confirmedTotal":40,"racOccupied":3,"racTotal":18,"wlOccupied":2,"wlTotal":10}
}
```

---

### 1F — Corrupted File Header in waitlist_manager.cpp
**Files:** `core/src/waitlist_manager.cpp`

Lines 1-11 had code fragments (`count++;`, `return true;`, etc.) interleaved inside the opening `/* */` comment block from a botched AI edit. Compiled fine (inside comment) but was confusing and unmaintainable.

**Fix:** Replaced with a clean standard comment header.

---

## Verification Results

Tested via JSON server mode (`./bin/railway --server`):

| Test | Result |
|------|--------|
| Book 40 confirmed + 18 RAC + 3 WL | ✅ Correct status/counts |
| SUMMARY after booking | ✅ Returns real counts (not hardcoded) |
| CHART returns berth/RAC/WL data | ✅ Full JSON arrays |
| Cancel RAC passenger (middle, not front) | ✅ RAC count decreases, WL promoted to RAC |
| Cancel WL passenger (middle, not front) | ✅ WL count decreases, positions renumber |
| Cancel CONFIRMED passenger | ✅ Berth freed, RAC promoted to confirmed, WL promoted to RAC |

---

## What Was NOT Changed in Phase 1

These are known issues deferred to Phase 2:
- Berths 33-40 (SIDE_LOWER) can still be assigned as confirmed (should be excluded)
- Senior/female preference is still forcibly overwritten to LOWER
- CSV names with commas will still break persistence
- Cancel response doesn't include promotion details (API expects `promotions` array)
- Freed berth may not be reused for the promoted RAC passenger

---

## Context for Future Reference

- The C++ binary is at `core/bin/railway`
- Build with: `cd core && make` or `make clean && make`
- JSON server mode: `./bin/railway --server` (reads JSON from stdin, writes JSON to stdout)
- The `.deque` change is the one thing most likely to confuse future readers — `std::deque` was chosen specifically because it doesn't invalidate pointers on `push_back`, unlike `std::vector`
- `racSlot` on a passenger stores the **raw array index** in the circular queue, not the logical position from front. `removeBySlot()` uses this raw index to find the entry.
- The `removeBySlot` compaction shifts entries forward within the circular layout, then updates `racSlot` on all remaining passengers so their stored slot indices stay accurate.
