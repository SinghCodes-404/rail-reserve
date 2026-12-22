#include "cli.h"
#include "json_server.h"
#include <string>

// ./bin/railway            menu in the terminal
// ./bin/railway --server   JSON lines on stdin and stdout, used by the API
int main(int argc, char* argv[]) {
    BookingEngine engine;
    if (argc > 1 && std::string(argv[1]) == "--server") {
        JsonServer(engine, "bookings.dat").run();
    } else {
        runCLI(engine);
    }
    return 0;
}
