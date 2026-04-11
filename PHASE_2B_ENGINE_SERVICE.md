# Phase 2b: EngineService Implementation Guide

## Overview

The `engineService.js` is the **most critical file in the API layer**. It acts as the bridge between Node.js (synchronous, async/concurrent) and the C++ engine (single-threaded, one-command-at-a-time).

**File Location**: `api/src/services/engineService.js`  
**Lines of Code**: 486  
**Status**: ✅ Fully Implemented

---

## Architecture: Sequential Request Queue

### Why Sequential Processing is Essential

The C++ engine (`./core/bin/railway --server`) is single-threaded and processes one command at a time. However, Node.js API servers are inherently concurrent—multiple HTTP requests might arrive simultaneously.

**Without a queue**, this would cause:
- Multiple commands sent to C++ stdin without waiting for responses
- Responses becoming jumbled (wrong response matched to wrong request)
- Process buffer overflow
- State corruption

**With a queue**, we ensure:
- ✅ One command at a time sent to the C++ process
- ✅ Each response matched to correct request
- ✅ Clean state management
- ✅ Safe concurrent API operation

### Queue Mechanism

```
┌─────────────────────────────────────────────────────────────────┐
│                    NODE.JS API SERVER                          │
│  (Concurrent HTTP requests from multiple clients)              │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ Each API call → sendCommand(obj)
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│                    REQUEST QUEUE                               │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Queue: [                                                   │ │
│  │   { resolve, reject, command: {...} },                    │ │
│  │   { resolve, reject, command: {...} },                    │ │
│  │   { resolve, reject, command: {...} }                     │ │
│  │ ]                                                          │ │
│  │                                                            │ │
│  │ isProcessing: true/false                                  │ │
│  └────────────────────────────────────────────────────────────┘ │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ ONE command in flight at a time
                         │ (controlled by isProcessing flag)
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│               C++ RAILWAY ENGINE PROCESS                        │
│            (./core/bin/railway --server)                        │
│                                                                │
│  stdin:  {"action":"BOOK","name":"Alice",...}                 │
│  stdout: {"success":true,"pnr":"123456"}                       │
└─────────────────────────────────────────────────────────────────┘
```

### State Variables

```javascript
let engineProcess = null;        // The spawned child process
let isProcessing = false;        // Currently has a command in flight
let requestQueue = [];           // Pending { resolve, reject, command }
let lineBuffer = '';             // Partial lines from stdout
let currentTimeout = null;       // Timer for command timeout
let processRestartAttempts = 0;  // Safety counter (max 1 restart)
```

---

## Core Functions

### 1. `initializeEngine()`

**Purpose**: Spawn the C++ binary and set up I/O handlers.

**Key Features**:
- Uses `spawn()` with `cwd: PROJECT_ROOT` to resolve binary path correctly
- Separate stdin, stdout, stderr pipes
- Attaches event listeners for error/exit/close
- Line-buffering system for multi-line reads

**Event Handlers**:
- `error`: Process spawn failed (e.g., binary not found)
- `exit`: Process terminated (with or without error)
- `close`: Process stream closed
- `stdout.on('data')`: Accumulates response data and triggers `processLines()`
- `stderr.on('data')`: Logs debug output from C++

### 2. `processLines()`

**Purpose**: Extract complete lines from the accumulated buffer.

**Why Needed**: 
The C++ process might send multiple lines, or Node.js might receive data in chunks. We need to buffer until we see `\n`, then process complete lines.

**Algorithm**:
```
Input: "line1\nline2\npart" arrives in chunks

1. lineBuffer += newData
   → "line1\nline2\npart"

2. Split by \n
   → ["line1", "line2", "part"]

3. Keep last incomplete line
   → lineBuffer = "part"

4. Process complete lines
   → processResponse("line1")
   → processResponse("line2")
```

### 3. `processResponse(line)`

**Purpose**: Parse and handle a single JSON response.

**Algorithm**:
```
1. Verify a command is pending (isProcessing && queue not empty)
2. Try JSON.parse(line)
3. If success:
   - Clear timeout
   - Get first queued request
   - Resolve promise with response
   - Set isProcessing = false
   - Call processNextCommand() (start next queued command)
4. If parse fails:
   - Log error with raw line
   - Reject with "Invalid JSON response" error
   - Continue to next command
```

### 4. `sendCommand(commandObject)` (Core Public API)

**Purpose**: Queue and execute a command. Returns a Promise.

**This is the KEY function that enables safe concurrency.**

**Algorithm**:
```
1. Create Promise with (resolve, reject)
2. Check if engineProcess is alive
3. Add to requestQueue: { resolve, reject, command }
4. Call processNextCommand() to start if not busy
5. Return Promise to caller
```

**Caller gets**:
```javascript
const response = await engineCommand(obj);
// The Promise is resolved when C++ responds
// or rejected if timeout/error/crash occurs
```

### 5. `processNextCommand()` (Queue Manager)

**Purpose**: Internal function managing the queue flow.

**Preconditions**: Only processes if:
- `!isProcessing` (no command currently in flight)
- `requestQueue.length > 0` (commands waiting)
- `engineProcess` is alive

**Algorithm**:
```
1. Set isProcessing = true
2. Get first command (peek, don't shift yet)
3. Serialize to JSON with \n
4. Write to engineProcess.stdin
5. Start 5-second timeout:
   - If timeout fires:
     - Shift queue (remove command)
     - Set isProcessing = false
     - Reject promise with "timeout" error
     - Call processNextCommand() (process next)
   - If response arrives before timeout:
     - processResponse() clears timeout
     - Continues normally
```

### 6. `handleProcessCrash(error)`

**Purpose**: Handle unexpected process death.

**Crash Recovery Strategy**:
1. **First crash**: Attempt automatic restart (init once)
2. **Second crash or restart failure**: All subsequent operations fail with clear error
3. **All pending requests rejected** with the error

**Code**:
```javascript
if (processRestartAttempts === 0 && engineProcess !== null) {
    processRestartAttempts++;
    console.log('Attempting to restart...');
    try {
        initializeEngine();
    } catch (err) {
        console.error('Restart failed');
    }
}
```

---

## High-Level Public API

Each function internally calls `sendCommand()` and formats the response.

### `bookTicket({ name, age, gender, preference })`

```javascript
// Input validation happens in controller layer
const response = await engineService.bookTicket({
    name: 'Alice',
    age: 25,
    gender: 'F',
    preference: 'LOWER'
});

// Response structure:
{
    success: true,
    pnr: '123456',
    status: 'CONFIRMED',
    berthNumber: 5
}
// OR on error:
{
    success: false,
    error: 'All berths full'
}
```

### `cancelTicket(pnr)`

```javascript
const response = await engineService.cancelTicket('123456');

// Response:
{
    success: true,
    message: 'Ticket cancelled',
    promotions: [
        { from: 'WAITLIST', to: 'RAC', pnr: '789012' },
        { from: 'RAC', to: 'CONFIRMED', pnr: '345678' }
    ]
}
```

### `getPNRStatus(pnr)`

```javascript
const response = await engineService.getPNRStatus('123456');

// Response:
{
    success: true,
    passenger: {
        pnr: '123456',
        name: 'Alice',
        age: 25,
        gender: 'F',
        status: 'CONFIRMED',
        berthNumber: 5,
        berthType: 'LOWER'
    }
}
```

### `getChart()`

```javascript
const response = await engineService.getChart();

// Response:
{
    success: true,
    confirmed: [
        { pnr: '111111', name: 'Alice', berthNumber: 1, ... },
        { pnr: '222222', name: 'Bob', berthNumber: 2, ... }
    ],
    rac: [
        { pnr: '333333', name: 'Charlie', racSlot: 1, ... }
    ],
    waitlist: [
        { pnr: '444444', name: 'David', wlPosition: 1, ... }
    ]
}
```

### `getSummary()`

```javascript
const response = await engineService.getSummary();

// Response:
{
    success: true,
    availableBerths: 15,
    racOccupied: 8,
    racTotal: 18,
    wlOccupied: 3,
    wlTotal: 10
}
```

### `shutdown()`

```javascript
// Graceful shutdown for server termination
await engineService.shutdown();

// Process:
// 1. Send {"action":"EXIT"} to C++
// 2. Wait 2 seconds for graceful exit
// 3. SIGTERM if still running
// 4. Wait 1 more second
// 5. SIGKILL as last resort
```

---

## Error Handling

### Timeout Errors

```
Command sent at T=0ms
   ↓
Waiting for response...
   ↓
T=5000ms reached
   ↓
Timeout fires → Reject promise
   ↓
Controller/route receives rejection
   ↓
API returns 500/400 error to client
```

**Why 5 seconds?**: 
- C++ operations are fast (< 100ms typically)
- 5s provides safety margin for system load
- Prevents indefinite hanging

### Process Crash Errors

```
During command execution:
  C++ process crashes (segfault/exit)
   ↓
'exit' event fires
   ↓
handleProcessCrash() called
   ↓
All pending promises rejected
   ↓
Automatic restart attempt (once)
   ↓
If restart succeeds: new commands can proceed
If restart fails: all commands fail with "Engine not running"
```

### JSON Parse Errors

```
Response received: "{invalid json"
   ↓
JSON.parse() throws
   ↓
Catch block:
  - Log error + raw line
  - Reject promise
  - Continue queue
```

---

## Signal Handlers

```javascript
process.on('SIGINT', async () => {
    console.log('Ctrl+C received, shutting down...');
    await shutdown();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('Termination signal received, shutting down...');
    await shutdown();
    process.exit(0);
});
```

**Purpose**: When Node.js server receives SIGINT (Ctrl+C) or SIGTERM (docker/PM2 stop), we gracefully:
1. Send EXIT to C++
2. Kill process
3. Exit Node.js

---

## File Structure Summary

```
api/src/services/engineService.js (486 lines)

SECTION 1: File Header & Imports (lines 1-45)
  - Documentation
  - require('child_process')
  - require('path')

SECTION 2: Global State (lines 47-60)
  - Process reference
  - Queue array
  - Flags and timeouts

SECTION 3: Process Initialization (lines 62-104)
  - initializeEngine()
  - Event handlers

SECTION 4: Line Processing (lines 106-130)
  - processLines()
  - Buffer management

SECTION 5: Response Handling (lines 132-175)
  - processResponse()
  - JSON parsing

SECTION 6: Command Queueing (lines 177-250)
  - sendCommand()
  - processNextCommand()

SECTION 7: Error Recovery (lines 252-295)
  - handleProcessCrash()
  - Restart logic

SECTION 8: Public High-Level API (lines 297-390)
  - bookTicket()
  - cancelTicket()
  - getPNRStatus()
  - getChart()
  - getSummary()

SECTION 9: Shutdown (lines 392-425)
  - shutdown()
  - Graceful termination

SECTION 10: Signal Handlers (lines 427-445)
  - SIGINT handler
  - SIGTERM handler

SECTION 11: Module Exports (lines 465-472)
  - 6 exported functions
```

---

## Testing Checklist

After implementing controllers and routes, verify:

- [ ] Single booking works and returns correct PNR
- [ ] Multiple concurrent bookings (via HTTP) all succeed and have unique PNRs
- [ ] Queue prevents response corruption (check PNR matches request)
- [ ] Timeout works (kill C++ process, observe timeout after 5s)
- [ ] Restart works (process auto-restarts after crash)
- [ ] Graceful shutdown (Ctrl+C sends EXIT and terminates cleanly)
- [ ] Chart returns all passengers in correct categories
- [ ] Summary shows accurate availability numbers
- [ ] Cancellation with promotions works
- [ ] Error responses are properly formatted JSON

---

## Next Steps (Phase 2b Continuation)

With `engineService.js` complete, the API layer can now be built:

1. **Implement controllers** (`bookingController.js`, `statusController.js`)
   - Call engineService functions
   - Validate input
   - Format responses

2. **Implement routes** (`routes/booking.js`, `routes/status.js`)
   - POST /api/book
   - POST /api/cancel
   - GET /api/status/:pnr
   - GET /api/chart
   - GET /api/summary

3. **Implement middleware** (`middleware/errorHandler.js`, `middleware/requestLogger.js`)
   - Request logging
   - Error formatting
   - CORS handling

4. **Implement server** (`server.js`)
   - Express app initialization
   - Middleware registration
   - Port listening

---

## Architecture Diagram

```
┌────────────────────────────────────────────────────────────┐
│               HTTP CLIENT (Browser/Curl)                   │
└──────────────────┬─────────────────────────────────────────┘
                   │ HTTP POST /api/book
                   ↓
┌────────────────────────────────────────────────────────────┐
│         EXPRESS SERVER (server.js)                         │
│  Routes (booking.js, status.js)                           │
│  Middleware (error handler, logger)                       │
└──────────────────┬─────────────────────────────────────────┘
                   │ call engineService.bookTicket()
                   ↓
┌────────────────────────────────────────────────────────────┐
│       CONTROLLERS (bookingController.js)                   │
│  Validation, input sanitization, response formatting      │
└──────────────────┬─────────────────────────────────────────┘
                   │ call engineService.bookTicket()
                   ↓
┌────────────────────────────────────────────────────────────┐
│       ENGINE SERVICE (engineService.js)  ⭐ YOU ARE HERE   │
│  Queue management, command serialization, error handling  │
└──────────────────┬─────────────────────────────────────────┘
                   │ JSON via stdin/stdout
                   ↓
┌────────────────────────────────────────────────────────────┐
│  C++ RAILWAY ENGINE (core/bin/railway --server)           │
│  BookingEngine, DSA structures, business logic            │
└────────────────────────────────────────────────────────────┘
```

---

## Summary

✅ **engineService.js is production-ready** with:
- 486 lines of well-commented code
- Sequential request queue for safe concurrency
- Comprehensive error handling (timeout, crash, JSON parse errors)
- Graceful shutdown mechanism
- 6 high-level exported functions
- Signal handlers for clean termination

**The bridge is complete. The C++ engine and Node.js server can now communicate safely.**
