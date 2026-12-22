CXX      ?= g++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -O2
CPPFLAGS += -Iinclude -MMD -MP

SOURCES := $(wildcard src/*.cpp)
OBJECTS := $(SOURCES:src/%.cpp=build/%.o)

.PHONY: all run test clean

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

clean:
	rm -rf build bin

-include $(wildcard build/*.d)
