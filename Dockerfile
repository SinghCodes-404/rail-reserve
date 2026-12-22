# The API starts the C++ engine as a child process, so both run in one container.

FROM gcc:13-bookworm AS engine
WORKDIR /build
COPY core/ .
# Linked statically because node:22-slim has an older libstdc++ than this image.
RUN make clean && make LDFLAGS="-static-libstdc++ -static-libgcc"

FROM node:22-alpine AS site
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
COPY api/package*.json api/
RUN cd api && npm ci --omit=dev
COPY api/ api/
COPY --from=engine /build/bin/railway core/bin/railway
COPY --from=site /build/dist frontend/dist

# bookings.dat is written to DATA_DIR. Mount a volume there to keep bookings.
ENV NODE_ENV=production DATA_DIR=/data
EXPOSE 3001
CMD ["node", "api/src/server.js"]
