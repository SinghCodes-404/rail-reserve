# EngineService.js Quick Reference Card

## 📋 File Overview
- **Location**: `api/src/services/engineService.js`
- **Lines**: 486
- **Purpose**: Bridge between Node.js API and C++ engine
- **Status**: ✅ Complete and ready for use

---

## 🚀 Quick Start (Usage in Controllers)

```javascript
// Import the service
const engineService = require('../services/engineService');

// Book a ticket (returns Promise)
const bookResult = await engineService.bookTicket({
    name: 'Alice Johnson',
    age: 28,
    gender: 'F',
    preference: 'LOWER'
});
// Result: { success: true, pnr: '123456', status: 'CONFIRMED', berthNumber: 5 }

// Cancel a ticket
const cancelResult = await engineService.cancelTicket('123456');
// Result: { success: true, message: '...', promotions: [...] }

// Get status
const statusResult = await engineService.getPNRStatus('123456');
// Result: { success: true, passenger: {...} }

// Get chart
const chartResult = await engineService.getChart();
// Result: { success: true, confirmed: [...], rac: [...], waitlist: [...] }

// Get summary
const summaryResult = await engineService.getSummary();
// Result: { success: true, availableBerths: 20, racOccupied: 8, ... }

// Graceful shutdown
await engineService.shutdown();
```

---

## 📦 Exported Functions (6 Total)

| Function | Input | Output | Purpose |
|----------|-------|--------|---------|
| `bookTicket(opts)` | `{name, age, gender, preference}` | `{success, pnr, status, ...}` | Book new ticket |
| `cancelTicket(pnr)` | `pnr: string` | `{success, message, promotions}` | Cancel booking |
| `getPNRStatus(pnr)` | `pnr: string` | `{success, passenger}` | Query PNR status |
| `getChart()` | none | `{success, confirmed, rac, waitlist}` | Full train chart |
| `getSummary()` | none | `{success, availableBerths, ...}` | Availability stats |
| `shutdown()` | none | Promise | Graceful exit |

---

## 🔄 Queue Mechanism (Core Concept)

```
Multiple HTTP requests arrive concurrently
         ↓
sendCommand() adds each to queue as Promise
         ↓
processNextCommand() processes ONE at a time
         ↓
Request waits in queue (Promise pending)
         ↓
C++ responds with JSON
         ↓
Promise resolves with response
         ↓
API returns HTTP response to client
         ↓
Next queued command starts automatically
```

---

## ⏰ Timeout Behavior

```
Command sent at T=0ms
         ↓
Waiting for C++ response...
         ↓
T = 5000ms
         ↓
No response received → TIMEOUT
         ↓
Promise rejected: "Command timeout: no response after 5000ms"
         ↓
Request removed from queue
         ↓
Next command starts
```

---

## 💥 Error Handling

| Error Type | Cause | Handling |
|-----------|-------|----------|
| **Timeout** | No response after 5s | Reject promise, continue queue |
| **JSON Parse** | C++ sends invalid JSON | Log error, reject, continue |
| **Process Crash** | C++ segfaults/exits | Auto-restart once, reject pending |
| **Write Error** | stdin pipe broken | Trigger crash handler |
| **Process Not Running** | NULL reference | Reject with "Engine not running" |

---

## 🔧 Global State Variables

```javascript
let engineProcess = null;          // The spawned C++ process
let isProcessing = false;          // true when command in flight
let requestQueue = [];             // Pending { resolve, reject, command }
let lineBuffer = '';               // Accumulated stdout data
let currentTimeout = null;         // Timeout handle
let processRestartAttempts = 0;    // 0 or 1 (max restarts)

const MAX_TIMEOUT_MS = 5000;       // 5 second timeout
const ENGINE_PATH = '../../core/bin/railway';  // Relative path
const PROJECT_ROOT = '../../';     // Working directory for spawn
```

---

## 📊 Queue State Diagram

```
           IDLE STATE
              ↓
    Queue empty, isProcessing=false
              ↓
        Request arrives
              ↓
    sendCommand() called
              ↓
    Add to queue, call processNextCommand()
              ↓
        ACTIVE STATE
              ↓
    isProcessing=true, timeout started
              ↓
    Wait for C++ response...
              ↓
    Response arrives OR timeout fires
              ↓
    Resolve/reject promise
              ↓
    isProcessing=false
              ↓
    Check if queue has more
              ↓
    If yes: process next (stay ACTIVE)
    If no:  go back IDLE
```

---

## 🔐 Process Lifecycle

```
initializeEngine()
    ↓
spawn('./core/bin/railway', ['--server'], {cwd: PROJECT_ROOT})
    ↓
Attach event handlers:
    - error → handleProcessCrash()
    - exit → handleProcessCrash()
    - close → handleProcessCrash()
    - stdout.on('data') → processLines()
    - stderr.on('data') → log to console
    ↓
READY FOR COMMANDS
    ↓
Commands process via queue
    ↓
[CRASH DETECTED]
    ↓
handleProcessCrash() called
    ↓
Reject all pending promises
    ↓
Attempt restart once: initializeEngine()
    ↓
If restart succeeds: Ready again
If restart fails: All future commands fail
    ↓
[SERVER RECEIVES SIGINT/SIGTERM]
    ↓
shutdown() called
    ↓
Send {"action":"EXIT"} to C++
    ↓
Wait 2 seconds
    ↓
SIGTERM → wait 1 second
    ↓
SIGKILL as last resort
    ↓
process.exit(0)
```

---

## 🎯 Request Queue Processing Algorithm

```
sendCommand(commandObject) {
    1. Create Promise(resolve, reject)
    2. Check if engineProcess exists
    3. Add {resolve, reject, command} to requestQueue
    4. Call processNextCommand()
    5. Return Promise to caller
}

processNextCommand() {
    1. If isProcessing OR queue empty OR process dead → return
    2. Set isProcessing = true
    3. Get command from queue[0] (peek, not shift)
    4. Serialize to JSON + '\n'
    5. Write to engineProcess.stdin
    6. Start 5-second timeout:
        - If timeout fires:
          - Shift queue
          - Reject promise
          - Set isProcessing = false
          - Recursively call processNextCommand()
}

processResponse(line) {
    1. Check isProcessing AND queue not empty
    2. Parse line as JSON
    3. On success:
        - Clear timeout
        - Shift queue
        - Resolve promise with response
        - Set isProcessing = false
        - Call processNextCommand()
    4. On error:
        - Log JSON parse error
        - Still shift queue
        - Reject promise
        - Call processNextCommand()
}
```

---

## 📝 Signal Flow Example

```
HTTP Client (Browser)
    │
    ├─→ POST /api/book
    │   Data: {name: "Alice", age: 25, gender: "F", preference: "LOWER"}
    │
    ├─→ Controller validates input
    │
    ├─→ Calls: await engineService.bookTicket({...})
    │
    ├─→ engineService.sendCommand({action: "BOOK", ...})
    │
    ├─→ Queue: [{resolve, reject, command: {...}}]
    │
    ├─→ processNextCommand() executes
    │
    ├─→ JSON sent to C++ stdin:
    │   {"action":"BOOK","name":"Alice","age":25,"gender":"F","preference":"LOWER"}
    │
    ├─→ [WAIT FOR C++ RESPONSE - UP TO 5 SECONDS]
    │
    ├→ C++ sends: {"success":true,"pnr":"123456","status":"CONFIRMED","berthNumber":5}
    │
    ├→ processLines() buffers data
    │
    ├→ processResponse(line) parses JSON
    │
    ├→ Promise resolves with: {success: true, pnr: "123456", ...}
    │
    ├→ Controller receives response
    │
    ├→ Controller formats HTTP response: {success: true, pnr: "123456", ...}
    │
    └─→ HTTP 200 sent to browser
```

---

## 🧪 Testing a Single Call

```javascript
// In your test or REPL
const engineService = require('./api/src/services/engineService');

// Test booking
(async () => {
    try {
        const result = await engineService.bookTicket({
            name: 'Test User',
            age: 30,
            gender: 'M',
            preference: 'UPPER'
        });
        console.log('Booking result:', result);
        
        // Expected output:
        // {
        //   success: true,
        //   pnr: "XXXXXX",
        //   status: "CONFIRMED|RAC|WAITLIST",
        //   berthNumber?: N,
        //   racSlot?: N,
        //   wlPosition?: N
        // }
    } catch (err) {
        console.error('Error:', err.message);
    }
})();
```

---

## 🐛 Debugging Checklist

- [ ] C++ binary exists at `core/bin/railway`
- [ ] `--server` flag produces JSON I/O in C++
- [ ] `console.log('[EngineService] Engine process initialized')` appears on startup
- [ ] Add `console.log('[Queue]', requestQueue.length)` to track queue size
- [ ] Verify 5-second timeout works (add artificial delay to C++)
- [ ] Test process crash recovery (kill C++ process, observe restart)
- [ ] Verify concurrent requests don't corrupt responses
- [ ] Check stderr logging for C++ debug output

---

## ✅ Pre-Integration Checklist

Before using in controllers/routes:

- [ ] File created: `api/src/services/engineService.js` (486 lines)
- [ ] Module exports: 6 functions (book, cancel, status, chart, summary, shutdown)
- [ ] Process spawns on module load
- [ ] Queue processes commands sequentially
- [ ] Timeouts work (5 seconds)
- [ ] Restart works on crash
- [ ] Error handling catches JSON parse errors
- [ ] Signal handlers (SIGINT/SIGTERM) work
- [ ] All comments explain the queue logic

---

## 📌 Key Takeaways

1. **Sequential Queue**: N concurrent HTTP requests → 1 at a time to C++
2. **Promise-based**: Each call returns a Promise
3. **5-second Timeout**: Prevents indefinite hanging
4. **Auto-restart**: Once on crash, fail-fast if second crash
5. **Graceful Shutdown**: EXIT command sent before process kill
6. **No External Deps**: Uses only Node.js built-ins (child_process, path)

---

**Status**: ✅ Ready for Phase 2b Controller Implementation
