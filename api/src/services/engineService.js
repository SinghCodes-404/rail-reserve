const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

let engineProcess = null;
let isProcessing = false;
let requestQueue = [];
let lineBuffer = '';
let currentTimeout = null;
let processRestartAttempts = 0;

const MAX_TIMEOUT_MS = 5000;
const PROJECT_ROOT = path.join(__dirname, '../../../');
const ENGINE_PATH = path.join(PROJECT_ROOT, 'core/bin/railway');
const ENGINE_ARGS = ['--server'];

const DATA_DIR = process.env.DATA_DIR || PROJECT_ROOT;

function initializeEngine() {
    fs.mkdirSync(DATA_DIR, { recursive: true });

    console.log('[EngineService] Spawning C++ engine process...');
    console.log(`  Binary: ${ENGINE_PATH}`);
    console.log(`  Data dir (CWD): ${DATA_DIR}`);

    engineProcess = spawn(ENGINE_PATH, ENGINE_ARGS, {
        cwd: DATA_DIR,
        stdio: ['pipe', 'pipe', 'pipe']
    });

    engineProcess.on('error', (err) => {
        console.error('[EngineService] Process error:', err);
        handleProcessCrash(new Error(`Process error: ${err.message}`));
    });

    engineProcess.on('exit', (code, signal) => {
        console.log(`[EngineService] Process exited: code=${code}, signal=${signal}`);
        engineProcess = null;
        handleProcessCrash(new Error(`Process exited with code ${code}`));
    });

    engineProcess.on('close', (code, signal) => {
        console.log(`[EngineService] Process closed: code=${code}, signal=${signal}`);
        if (engineProcess) {
            engineProcess = null;
            handleProcessCrash(new Error(`Process closed unexpectedly`));
        }
    });

    engineProcess.stdout.on('data', (data) => {
        lineBuffer += data.toString();
        processLines();
    });

    engineProcess.stderr.on('data', (data) => {
        console.log('[EngineService STDERR]', data.toString().trim());
    });

    engineProcess.stdin.on('error', (err) => {
        console.error('[EngineService] stdin error (handled):', err.code || err.message);
    });

    console.log('[EngineService] Engine process initialized successfully');
}

function processLines() {
    const lines = lineBuffer.split('\n');

    lineBuffer = lines[lines.length - 1];

    for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i].trim();
        if (line.length === 0) continue;

        processResponse(line);
    }
}

function processResponse(line) {
    if (!isProcessing || requestQueue.length === 0) {
        console.warn('[EngineService] Unexpected response, no pending request:', line);
        return;
    }

    try {
        const response = JSON.parse(line);

        if (currentTimeout) {
            clearTimeout(currentTimeout);
            currentTimeout = null;
        }

        const request = requestQueue.shift();
        isProcessing = false;

        request.resolve(response);

        processNextCommand();
    } catch (err) {
        console.error('[EngineService] JSON parse error:', err.message);
        console.error('[EngineService] Raw line:', line);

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

function sendCommand(commandObject) {
    return new Promise((resolve, reject) => {
        if (!engineProcess) {
            return reject(new Error('Engine process not running'));
        }

        requestQueue.push({
            resolve,
            reject,
            command: commandObject
        });

        processNextCommand();
    });
}

function processNextCommand() {
    if (isProcessing || requestQueue.length === 0 || !engineProcess) {
        return;
    }

    isProcessing = true;
    const request = requestQueue[0];

    try {
        const jsonString = JSON.stringify(request.command);
        const commandLine = jsonString + '\n';

        engineProcess.stdin.write(commandLine, 'utf8', (err) => {
            if (err) {
                console.error('[EngineService] Write error:', err);
                handleProcessCrash(err);
            }
        });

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

function handleProcessCrash(error) {
    console.error('[EngineService] Process crash detected:', error.message);

    if (currentTimeout) {
        clearTimeout(currentTimeout);
        currentTimeout = null;
    }
    isProcessing = false;

    while (requestQueue.length > 0) {
        const request = requestQueue.shift();
        request.reject(error);
    }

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

async function cancelTicket(pnr) {
    const command = {
        action: 'CANCEL',
        pnr
    };

    return sendCommand(command);
}

async function getPNRStatus(pnr) {
    const command = {
        action: 'STATUS',
        pnr
    };

    return sendCommand(command);
}

async function getChart() {
    const command = {
        action: 'CHART'
    };

    return sendCommand(command);
}

async function getSummary() {
    const command = {
        action: 'SUMMARY'
    };

    return sendCommand(command);
}

async function resetEngine() {
    const command = {
        action: 'RESET'
    };

    return sendCommand(command);
}

async function shutdown() {
    console.log('[EngineService] Initiating graceful shutdown...');

    if (!engineProcess) {
        console.log('[EngineService] Process already terminated');
        return;
    }

    try {
        const exitCommand = { action: 'EXIT' };
        const jsonString = JSON.stringify(exitCommand) + '\n';

        engineProcess.stdin.write(jsonString, 'utf8');

        await new Promise(resolve => setTimeout(resolve, 2000));

        if (engineProcess) {
            console.log('[EngineService] Force killing process...');
            engineProcess.kill('SIGTERM');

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

initializeEngine();

module.exports = {
    bookTicket,
    cancelTicket,
    getPNRStatus,
    getChart,
    getSummary,
    resetEngine,
    shutdown
};
