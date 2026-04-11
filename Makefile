# Railway Reservation System - Root Makefile
# ============================================
# Convenient build and run targets for the entire project
# (C++ engine + Node.js API)

.PHONY: help all clean core api install-api start-api dev-api full-start

# Default target
help:
	@echo "Railway Reservation System - Makefile Targets"
	@echo "=============================================="
	@echo ""
	@echo "C++ Engine Targets:"
	@echo "  make core           - Build C++ engine only (release mode)"
	@echo "  make core-debug     - Build C++ engine in debug mode"
	@echo "  make core-clean     - Clean C++ build artifacts"
	@echo ""
	@echo "Node.js API Targets:"
	@echo "  make install-api    - Install Node.js dependencies"
	@echo "  make start-api      - Start API server (port 3001)"
	@echo "  make dev-api        - Start API with nodemon (dev mode)"
	@echo ""
	@echo "Combined Targets:"
	@echo "  make all            - Build C++ engine (release)"
	@echo "  make full-start     - Build C++ then start API"
	@echo "  make clean          - Clean all build artifacts"
	@echo ""
	@echo "Example usage:"
	@echo "  make full-start     - Compile C++ and start API in one command"
	@echo ""

# ============================================================================
# C++ ENGINE TARGETS
# ============================================================================

core:
	@echo "Building C++ Railway Engine (release mode)..."
	cd core && make release
	@echo "✅ C++ engine built successfully!"

core-debug:
	@echo "Building C++ Railway Engine (debug mode)..."
	cd core && make debug
	@echo "✅ C++ engine built in debug mode!"

core-clean:
	@echo "Cleaning C++ build artifacts..."
	cd core && make clean
	@echo "✅ C++ build cleaned!"

# ============================================================================
# NODE.JS API TARGETS
# ============================================================================

install-api:
	@echo "Installing Node.js dependencies..."
	cd api && npm install
	@echo "✅ Dependencies installed!"

start-api: install-api
	@echo "Starting Railway Reservation API on port 3001..."
	@echo "API: http://localhost:3001"
	@echo "Health: curl http://localhost:3001/health"
	@echo "Press Ctrl+C to stop"
	@echo ""
	cd api && npm start

dev-api: install-api
	@echo "Starting Railway Reservation API in development mode (nodemon)..."
	@echo "API: http://localhost:3001"
	@echo "The server will auto-restart when files change"
	@echo "Press Ctrl+C to stop"
	@echo ""
	cd api && npm run dev

# ============================================================================
# COMBINED TARGETS
# ============================================================================

all: core
	@echo "✅ All build targets complete!"

full-start: core install-api
	@echo ""
	@echo "╔════════════════════════════════════════════════════════╗"
	@echo "║                                                        ║"
	@echo "║  🚀 Railway Reservation System - Full Startup          ║"
	@echo "║                                                        ║"
	@echo "║  C++ Engine:  ✅ Compiled and ready                    ║"
	@echo "║  Node.js API: ✅ Dependencies installed               ║"
	@echo "║                                                        ║"
	@echo "║  Starting API server on http://localhost:3001         ║"
	@echo "║                                                        ║"
	@echo "╚════════════════════════════════════════════════════════╝"
	@echo ""
	cd api && npm start

clean: core-clean
	@echo "Cleaning all artifacts..."
	@if [ -d "api/node_modules" ]; then rm -rf api/node_modules; echo "Removed api/node_modules"; fi
	@echo "✅ All artifacts cleaned!"

# ============================================================================
# DOCUMENTATION
# ============================================================================

# Note: This Makefile should be run from the project root directory
# Directory structure:
#   railway/
#   ├── Makefile (this file)
#   ├── core/
#   │   ├── Makefile
#   │   ├── main.cpp
#   │   └── bin/railway (compiled binary)
#   └── api/
#       ├── package.json
#       ├── src/
#       └── .env
#
# Prerequisites:
#   - C++: g++ compiler, make
#   - Node.js: v18+, npm
#
# Common workflows:
#
#   1. First time setup:
#      make full-start
#
#   2. Just rebuild C++ engine:
#      make core && make start-api
#
#   3. Development mode (auto-reload):
#      make dev-api
#
#   4. Clean everything and start fresh:
#      make clean && make full-start
