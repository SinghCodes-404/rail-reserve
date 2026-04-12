/*
 * ============================================================================
 * FILE: api/src/services/engineService.js
 * DESCRIPTION: Bridge service managing communication with C++ railway engine
 *
 * This service spawns the C++ binary (./core/bin/railway --server) as a
 * persistent child process and handles all JSON-based communication.
 *
 * KEY DESIGN DECISIONS:
 * 1. Single persistent process: The C++ engine is spawned once and reused
 *    for the lifetime of the Node.js server (efficient, maintains session state)
 * 
 * 2. Sequential request queue: Although Node.js is async/concurrent, the C++
 *    process handles one command at a time. We maintain a queue to ensure
 *    requests are processed sequentially. This prevents:
 *    - Multiple commands being sent without waiting for responses
 *    - Responses being matched to wrong requests
 *    - Process buffer overflow
 * 
 * 3. Timeout protection: Each command has a 5-second timeout. If no response
 *    arrives within 5 seconds, the request is rejected to prevent hanging.
 * 
 * 4. Graceful error recovery: If the process crashes, we attempt to restart
 *    it once. Subsequent operations fail with clear error messages.
 *
 * ============================================================================
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// ============================================================================
// GLOBAL STATE
// ============================================================================

let engineProcess = null;
let isProcessing = false;           // Flag: command currently in flight
let requestQueue = [];              // Array of { resolve, reject, command }
let lineBuffer = '';                // Accumulate partial lines from stdout
let currentTimeout = null;          // Timeout handle for current command
let processRestartAttempts = 0;     // Track restart attempts (max 1)

const MAX_TIMEOUT_MS = 5000;        // 5 second timeout per command
const PROJECT_ROOT = path.join(__dirname, '../../../');
const ENGINE_PATH = path.join(PROJECT_ROOT, 'core/bin/railway');
const ENGINE_ARGS = ['--server'];

// DATA_DIR is where bookings.dat is written.
// In production (Docker/Fly.io), set DATA_DIR=/data (mounted volume) so data
// survives redeployments. In development it falls back to the project root,
// which is the existing behaviour — no local workflow change required.
const DATA_DIR = process.env.DATA_DIR || PROJECT_ROOT;

// ============================================================================
// SPAWN AND INITIALIZE ENGINE PROCESS
// ============================================================================

function initializeEngine() {
    // Ensure the data directory exists (important in production where /data
    // may not exist if the volume hasn't been mounted yet on first boot)
    fs.mkdirSync(DATA_DIR, { recursive: true });

    console.log('[EngineService] Spawning C++ engine process...');
    console.log(`  Binary: ${ENGINE_PATH}`);
    console.log(`  Data dir (CWD): ${DATA_DIR}`);

    engineProcess = spawn(ENGINE_PATH, ENGINE_ARGS, {
        cwd: DATA_DIR,
        stdio: ['pipe', 'pipe', 'pipe']  // stdin, stdout, stderr
    });
    
    // Handle process errors
    engineProcess.on('error', (err) => {
        console.error('[EngineService] Process error:', err);
        handleProcessCrash(new Error(`Process error: ${err.message}`));
    });
    
    // Handle process exit
    engineProcess.on('exit', (code, signal) => {
        console.log(`[EngineService] Process exited: code=${code}, signal=${signal}`);
        engineProcess = null;
        handleProcessCrash(new Error(`Process exited with code ${code}`));
    });
    
    // Handle unexpected close
    engineProcess.on('close', (code, signal) => {
        console.log(`[EngineService] Process closed: code=${code}, signal=${signal}`);
        if (engineProcess) {
            engineProcess = null;
            handleProcessCrash(new Error(`Process closed unexpectedly`));
        }
    });
    
    // Set up stdout line-by-line reading
    // The C++ process outputs one JSON response per line
    engineProcess.stdout.on('data', (data) => {
        lineBuffer += data.toString();
        processLines();
    });
    
    // Log stderr (debug information from C++ engine)
    engineProcess.stderr.on('data', (data) => {
        console.log('[EngineService STDERR]', data.toString().trim());
    });

    // Stdin error handler — without this, an EPIPE write triggers Node's
    // "unhandled 'error' event" crash, killing the whole API. We handle
    // the same error via the write callback in processNextCommand.
    engineProcess.stdin.on('error', (err) => {
        console.error('[EngineService] stdin error (handled):', err.code || err.message);
    });

    console.log('[EngineService] Engine process initialized successfully');
}

// ============================================================================
// LINE BUFFER PROCESSING
// ============================================================================

/*
 * processLines(): Extract complete lines from the buffer and process them.
 * The C++ process outputs one JSON response per line, terminated with \n.
 * This function:
 * 1. Splits buffer by newlines
 * 2. Keeps incomplete lines in the buffer
 * 3. Processes complete lines as JSON responses
 */
function processLines() {
    const lines = lineBuffer.split('\n');
    
    // Keep the last incomplete line in the buffer
    // (it may be completed by the next data event)
    lineBuffer = lines[lines.length - 1];
    
    // Process all complete lines
    for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i].trim();
        if (line.length === 0) continue;  // Skip empty lines
        
        processResponse(line);
    }
}

// ============================================================================
// RESPONSE PROCESSING
// ============================================================================

/*
 * processResponse(line): Handle a single JSON response line from the C++ process.
 * This is called when we have a complete line of output.
 * We attempt to parse it as JSON and resolve the pending promise.
 */
function processResponse(line) {
    if (!isProcessing || requestQueue.length === 0) {
        console.warn('[EngineService] Unexpected response, no pending request:', line);
        return;
    }
    
    try {
        const response = JSON.parse(line);
        
        // Clear the timeout since we got a response
        if (currentTimeout) {
            clearTimeout(currentTimeout);
            currentTimeout = null;
        }
        
        // Get the pending request
        const request = requestQueue.shift();
        isProcessing = false;
        
        // Resolve the promise with the response
        request.resolve(response);
        
        // Process next queued command if any
        processNextCommand();
        
    } catch (err) {
        console.error('[EngineService] JSON parse error:', err.message);
        console.error('[EngineService] Raw line:', line);
        
        // Still consume the response and move on
        if (currentTimeout) {
            clearTimeout(currentTimeout);
            currentTimeout = null;
        }
        
        const request = requestQueue.shift();
        isProcessing = false;
        request.reject(new Error(`Invalid JSON response from engine: ${line}`));
        
        processNextCommand();
    }
}

// ============================================================================
// COMMAND QUEUEING AND PROCESSING
// ============================================================================

/*
 * sendCommand(commandObject): Queue and execute a command.
 * 
 * This is the core function that enables sequential processing:
 * 1. Wrap the command in a Promise
 * 2. Add it to the queue
 * 3. Process it when no other command is in flight
 * 
 * The sequential nature ensures:
 * - One command at a time is sent to the C++ process
 * - Responses are matched to correct requests
 * - Process buffer is never overflowed
 * - State is consistent
 */
function sendCommand(commandObject) {
    return new Promise((resolve, reject) => {
        // Verify process is alive
        if (!engineProcess) {
            return reject(new Error('Engine process not running'));
        }
        
        // Add to queue
        requestQueue.push({
            resolve,
            reject,
            command: commandObject
        });
        
        // Start processing if not already doing so
        processNextCommand();
    });
}

/*
 * processNextCommand(): Internal function to process the next queued command.
 * Only processes if:
 * 1. A command is queued
 * 2. No command is currently processing
 * 3. The process is alive
 */
function processNextCommand() {
    // Don't start if already processing or queue is empty
    if (isProcessing || requestQueue.length === 0 || !engineProcess) {
        return;
    }
    
    isProcessing = true;
    const request = requestQueue[0];  // Peek, don't shift yet
    
    try {
        // Serialize command to JSON with newline
        const jsonString = JSON.stringify(request.command);
        const commandLine = jsonString + '\n';
        
        // Write to C++ process stdin
        engineProcess.stdin.write(commandLine, 'utf8', (err) => {
            if (err) {
                console.error('[EngineService] Write error:', err);
                handleProcessCrash(err);
            }
        });
        
        // Set timeout for this command
        currentTimeout = setTimeout(() => {
            console.error('[EngineService] Command timeout after ' + MAX_TIMEOUT_MS + 'ms');
            currentTimeout = null;
            
            const timedOutRequest = requestQueue.shift();
            isProcessing = false;
            timedOutRequest.reject(new Error('Command timeout: no response after ' + MAX_TIMEOUT_MS + 'ms'));
            
            processNextCommand();
        }, MAX_TIMEOUT_MS);
        
    } catch (err) {
        console.error('[EngineService] Error sending command:', err);
        currentTimeout = null;
        
        const failedRequest = requestQueue.shift();
        isProcessing = false;
        failedRequest.reject(err);
        
        processNextCommand();
    }
}

// ============================================================================
// ERROR RECOVERY: PROCESS CRASH HANDLING
// ============================================================================

/*
 * handleProcessCrash(error): Handle unexpected process termination.
 * 
 * Strategy:
 * 1. If this is the first crash, attempt to restart once
 * 2. Reject all pending requests with the error
 * 3. Clear process reference
 * 4. If restart fails or is second crash, all operations will fail
 */
function handleProcessCrash(error) {
    console.error('[EngineService] Process crash detected:', error.message);
    
    // Clear active state
    if (currentTimeout) {
        clearTimeout(currentTimeout);
        currentTimeout = null;
    }
    isProcessing = false;
    
    // Reject all pending requests
    while (requestQueue.length > 0) {
        const request = requestQueue.shift();
        request.reject(error);
    }
    
    // Attempt to restart process once
    if (processRestartAttempts === 0 && engineProcess !== null) {
        processRestartAttempts++;
        console.log('[EngineService] Attempting to restart process...');
        try {
            initializeEngine();
        } catch (restartErr) {
            console.error('[EngineService] Restart failed:', restartErr);
        }
    } else {
        console.error('[EngineService] Process will not restart (attempts exhausted or already null)');
        engineProcess = null;
    }
}

// ============================================================================
// PUBLIC API: HIGH-LEVEL COMMAND FUNCTIONS
// ============================================================================

/*
 * bookTicket(options): Book a new ticket.
 * 
 * Input: { name, age, gender, preference }
 *   name: string (passenger name)
 *   age: number (1-100)
 *   gender: 'M' or 'F'
 *   preference: 'LOWER', 'MIDDLE', or 'UPPER'
 * 
 * Output: { success, pnr, status, [berthNumber|racSlot|wlPosition] }
 */
async function bookTicket({ name, age, gender, preference }) {
    const command = {
        action: 'BOOK',
        name,
        age,
        gender,
        preference
    };
    
    return sendCommand(command);
}

/*
 * cancelTicket(pnr): Cancel a booking by PNR.
 * 
 * Input: pnr (string, 6 digits)
 * 
 * Output: { success, message, [promotions] }
 *   promotions: array of promotion details if any occurred
 */
async function cancelTicket(pnr) {
    const command = {
        action: 'CANCEL',
        pnr
    };
    
    return sendCommand(command);
}

/*
 * getPNRStatus(pnr): Get passenger status by PNR.
 * 
 * Input: pnr (string, 6 digits)
 * 
 * Output: { success, [passenger, error] }
 *   passenger: full passenger details including status and location
 */
async function getPNRStatus(pnr) {
    const command = {
        action: 'STATUS',
        pnr
    };
    
    return sendCommand(command);
}

/*
 * getChart(): Get full train chart.
 * 
 * Output: { success, [confirmed, rac, waitlist, error] }
 *   confirmed: array of passengers with confirmed berths
 *   rac: array of passengers in RAC
 *   waitlist: array of passengers in waitlist
 */
async function getChart() {
    const command = {
        action: 'CHART'
    };
    
    return sendCommand(command);
}

/*
 * getSummary(): Get availability summary.
 *
 * Output: { success, [availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, error] }
 */
async function getSummary() {
    const command = {
        action: 'SUMMARY'
    };

    return sendCommand(command);
}

/*
 * resetEngine(): Clear all bookings and reinitialize engine state.
 * For demo/testing use only.
 *
 * Output: { success, message }
 */
async function resetEngine() {
    const command = {
        action: 'RESET'
    };

    return sendCommand(command);
}

// ============================================================================
// SHUTDOWN AND CLEANUP
// ============================================================================

/*
 * shutdown(): Gracefully shutdown the engine service.
 * 
 * Process:
 * 1. Send EXIT command to C++ engine (allows graceful cleanup)
 * 2. Wait briefly for exit
 * 3. Force kill if process doesn't exit
 */
async function shutdown() {
    console.log('[EngineService] Initiating graceful shutdown...');
    
    if (!engineProcess) {
        console.log('[EngineService] Process already terminated');
        return;
    }
    
    try {
        // Send EXIT command
        const exitCommand = { action: 'EXIT' };
        const jsonString = JSON.stringify(exitCommand) + '\n';
        
        engineProcess.stdin.write(jsonString, 'utf8');
        
        // Give it 2 seconds to exit gracefully
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        if (engineProcess) {
            console.log('[EngineService] Force killing process...');
            engineProcess.kill('SIGTERM');
            
            // Give it 1 more second
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            if (engineProcess) {
                console.log('[EngineService] Force killing with SIGKILL...');
                engineProcess.kill('SIGKILL');
            }
        }
    } catch (err) {
        console.error('[EngineService] Error during shutdown:', err);
    }
    
    console.log('[EngineService] Shutdown complete');
}

// ============================================================================
// PROCESS SIGNAL HANDLERS
// ============================================================================

process.on('SIGINT', async () => {
    console.log('[EngineService] SIGINT received, shutting down...');
    await shutdown();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('[EngineService] SIGTERM received, shutting down...');
    await shutdown();
    process.exit(0);
});

// ============================================================================
// INITIALIZATION
// ============================================================================

initializeEngine();

// ============================================================================
// MODULE EXPORTS
// ============================================================================

module.exports = {
    bookTicket,
    cancelTicket,
    getPNRStatus,
    getChart,
    getSummary,
    resetEngine,
    shutdown
};
