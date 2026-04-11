# ============================================================================
# Makefile for Railway Reservation System - C++ DSA Engine
# ============================================================================

CXX = g++
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -I./include
LDFLAGS = 

# Directories
SRC_DIR = src
INCLUDE_DIR = include
BIN_DIR = bin
BUILD_DIR = build

# Source and object files
SOURCES = $(SRC_DIR)/booking_engine.cpp $(SRC_DIR)/confirmed_list.cpp \
          $(SRC_DIR)/rac_manager.cpp $(SRC_DIR)/waitlist_manager.cpp \
          $(SRC_DIR)/pnr_registry.cpp main.cpp

OBJECTS = $(addprefix $(BUILD_DIR)/, $(notdir $(SOURCES:.cpp=.o)))

# Output binary
BINARY = $(BIN_DIR)/railway

# ============================================================================
# TARGETS
# ============================================================================

.PHONY: all clean run api help

all: $(BINARY)

# Create directories if they don't exist
$(BUILD_DIR):
	@mkdir -p $(BUILD_DIR)

$(BIN_DIR):
	@mkdir -p $(BIN_DIR)

# Compile main.cpp
$(BUILD_DIR)/main.o: main.cpp | $(BUILD_DIR)
	@echo "Compiling main.cpp..."
	$(CXX) $(CXXFLAGS) -c main.cpp -o $@

# Compile src/booking_engine.cpp
$(BUILD_DIR)/booking_engine.o: $(SRC_DIR)/booking_engine.cpp | $(BUILD_DIR)
	@echo "Compiling src/booking_engine.cpp..."
	$(CXX) $(CXXFLAGS) -c $< -o $@

# Compile src/confirmed_list.cpp
$(BUILD_DIR)/confirmed_list.o: $(SRC_DIR)/confirmed_list.cpp | $(BUILD_DIR)
	@echo "Compiling src/confirmed_list.cpp..."
	$(CXX) $(CXXFLAGS) -c $< -o $@

# Compile src/rac_manager.cpp
$(BUILD_DIR)/rac_manager.o: $(SRC_DIR)/rac_manager.cpp | $(BUILD_DIR)
	@echo "Compiling src/rac_manager.cpp..."
	$(CXX) $(CXXFLAGS) -c $< -o $@

# Compile src/waitlist_manager.cpp
$(BUILD_DIR)/waitlist_manager.o: $(SRC_DIR)/waitlist_manager.cpp | $(BUILD_DIR)
	@echo "Compiling src/waitlist_manager.cpp..."
	$(CXX) $(CXXFLAGS) -c $< -o $@

# Compile src/pnr_registry.cpp
$(BUILD_DIR)/pnr_registry.o: $(SRC_DIR)/pnr_registry.cpp | $(BUILD_DIR)
	@echo "Compiling src/pnr_registry.cpp..."
	$(CXX) $(CXXFLAGS) -c $< -o $@

# Link all objects into binary
$(BINARY): $(OBJECTS) | $(BIN_DIR)
	@echo "Linking railway..."
	$(CXX) $(CXXFLAGS) $(LDFLAGS) -o $@ $^
	@echo "✓ Build successful: $(BINARY)"

# Run the program
run: $(BINARY)
	@echo "Running Railway Reservation System..."
	@echo ""
	@./$(BINARY)

# Start Node.js REST API (requires npm install first)
api: $(BINARY)
	@echo "Starting Node.js REST API server..."
	@echo "Building C++ engine first..."
	@cd ../api && npm install && node src/server.js

# Clean build artifacts
clean:
	@echo "Cleaning build artifacts..."
	@rm -rf $(BUILD_DIR) $(BIN_DIR)
	@echo "✓ Clean complete"

# Help target
help:
	@echo "Railway Reservation System - Makefile Targets"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@echo "  all    - Build the railway binary (default)"
	@echo "  run    - Build and run interactive CLI"
	@echo "  api    - Build C++ engine and start Node.js REST API"
	@echo "  clean  - Remove build artifacts"
	@echo "  help   - Show this help message"
	@echo ""
	@echo "Flags:"
	@echo "  CXX=$(CXX)"
	@echo "  CXXFLAGS=$(CXXFLAGS)"
	@echo "  Output: $(BINARY)"

