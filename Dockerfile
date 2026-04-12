# ============================================================
# Railway Reservation System — Multi-stage Dockerfile
# ============================================================
#
# Stage 1: Compile the C++ engine on Linux (gcc image)
# Stage 2: Build the React frontend (node image)
# Stage 3: Lean runtime image — Node.js + binary + built frontend
#
# The C++ binary and Node.js API run in the same container because
# the engine is a child process communicating via stdin/stdout pipes,
# not a separate network service.
# ============================================================

# ------------------------------------------------------------
# Stage 1 — Compile C++ engine
# Uses the official GCC image (Debian Bookworm) to produce a
# Linux x86_64 binary. This stage is discarded after compilation.
# ------------------------------------------------------------
FROM gcc:13-bookworm AS cpp-builder

WORKDIR /build/core
COPY core/ .

# Build binary → core/bin/railway
# Static-link libstdc++ and libgcc so the binary doesn't depend on a
# specific GLIBCXX version at runtime. gcc:13-bookworm uses a newer
# libstdc++ than node:20-slim, which caused GLIBCXX_3.4.32 not found.
RUN make clean && make LDFLAGS="-static-libstdc++ -static-libgcc" && \
    echo "=== Binary produced ===" && ls -lh bin/railway

# ------------------------------------------------------------
# Stage 2 — Build React frontend
# Produces the static dist/ folder. Also discarded after build.
# ------------------------------------------------------------
FROM node:20-alpine AS frontend-builder

WORKDIR /build/frontend

# Install deps first (layer cached unless package.json changes)
COPY frontend/package*.json ./
RUN npm ci

# Copy source and build
COPY frontend/ .
RUN npm run build
# Output: /build/frontend/dist/

# ------------------------------------------------------------
# Stage 3 — Production runtime
# node:20-slim is Debian-based (glibc), same libc as gcc:13-bookworm.
# Alpine (musl libc) is NOT binary-compatible with glibc binaries.
# Install libstdc++6: node:20-slim omits it (Node.js is statically
# linked), but our C++ binary dynamically links against libstdc++.so.6.
# ------------------------------------------------------------
FROM node:20-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends libstdc++6 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── C++ binary ──────────────────────────────────────────────
COPY --from=cpp-builder /build/core/bin/railway ./core/bin/railway
RUN chmod +x ./core/bin/railway && \
    echo "=== Binary info ===" && ls -lh ./core/bin/railway && \
    echo "=== Dynamic libraries (libstdc++ should NOT appear) ===" && ldd ./core/bin/railway

# ── Node.js API ─────────────────────────────────────────────
# Copy package files first so this layer is cached if only source changes
COPY api/package*.json ./api/
RUN cd api && npm ci --omit=dev

COPY api/ ./api/

# ── Frontend (built static files) ───────────────────────────
COPY --from=frontend-builder /build/frontend/dist ./frontend/dist

# ── Data directory ───────────────────────────────────────────
# bookings.dat is written here (DATA_DIR=/data env var).
# Mount a named Fly.io volume at /data for persistence across deploys.
RUN mkdir -p /data

EXPOSE 3001

CMD ["node", "api/src/server.js"]
