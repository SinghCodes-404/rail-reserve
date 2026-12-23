CXX      ?= g++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -O2
CPPFLAGS += -Iinclude -MMD -MP

SOURCES := $(wildcard src/*.cpp)
OBJECTS := $(SOURCES:src/%.cpp=build/%.o)

.PHONY: all run test wasm clean

all: bin/railway

bin/railway: build/main.o $(OBJECTS) | bin
	$(CXX) $(CXXFLAGS) $(LDFLAGS) -o $@ $^

bin/tests: build/engine_test.o $(OBJECTS) | bin
	$(CXX) $(CXXFLAGS) $(LDFLAGS) -o $@ $^

build/main.o: main.cpp | build
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) -c $< -o $@

build/%.o: src/%.cpp | build
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) -c $< -o $@

build/%.o: tests/%.cpp | build
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) -c $< -o $@

bin build:
	mkdir -p $@

run: bin/railway
	./bin/railway

test: bin/tests
	./bin/tests

# The engine for the online demo. Needs Emscripten. The result is committed, so
# that the site can be built without it.
WASM := ../frontend/src/browser/engine.mjs
wasm:
	em++ $(CXXFLAGS) -Iinclude -o $(WASM) wasm.cpp $(SOURCES) \
		-sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,node \
		-sEXPORTED_FUNCTIONS=_railway_handle -sEXPORTED_RUNTIME_METHODS=ccall,FS

clean:
	rm -rf build bin

-include $(wildcard build/*.d)
