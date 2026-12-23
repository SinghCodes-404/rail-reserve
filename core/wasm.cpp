#include "json_server.h"
#include <map>
#include <memory>
#include <string>

// The engine for the online demo, compiled to WebAssembly. It takes the same JSON
// commands as the program with --server. Every data file gets its own train.

namespace {

struct Train {
    BookingEngine engine;
    JsonServer server;
    explicit Train(const std::string& file) : server(engine, file) {}
};

}  // namespace

extern "C" const char* railway_handle(const char* file, const char* line) {
    static std::map<std::string, std::unique_ptr<Train>> trains;
    static std::string reply;
    auto& train = trains[file];
    if (!train) train = std::make_unique<Train>(file);
    reply = train->server.handle(line);
    return reply.c_str();
}
