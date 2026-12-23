.PHONY: help install core wasm test dev seed clean

help:
	@echo "make install   install the API and site packages"
	@echo "make dev       build the engine, then run the API (3001) and the site (5173)"
	@echo "make seed      fill the running train with demo passengers"
	@echo "make test      run all tests"
	@echo "make wasm      rebuild the engine for the online demo, needs Emscripten"
	@echo "make clean     remove build output"

install:
	cd api && npm ci
	cd frontend && npm ci

core:
	$(MAKE) -C core

wasm:
	$(MAKE) -C core wasm

test: core
	$(MAKE) -C core test
	cd api && npm test
	cd frontend && npm test

dev: core
	@trap 'kill 0' INT TERM EXIT; \
	(cd api && npm run dev) & (cd frontend && npm run dev) & wait

seed:
	node scripts/seed-demo.mjs

clean:
	$(MAKE) -C core clean
	rm -rf frontend/dist
