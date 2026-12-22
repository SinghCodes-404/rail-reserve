#ifndef JSON_SERVER_H
#define JSON_SERVER_H

#include "booking_engine.h"
#include <map>
#include <string>

// Reads one JSON command per line and answers with one JSON line, which is how
// the Node API talks to the engine. Bookings are saved after every change.
class JsonServer {
public:
    JsonServer(BookingEngine& engine, std::string dataFile);

    std::string handle(const std::string& line);
    void run();  // stdin to stdout until EXIT or end of input

private:
    using Fields = std::map<std::string, std::string>;

    std::string book(const Fields& in);
    std::string cancel(const Fields& in);
    std::string status(const Fields& in) const;
    std::string chart() const;
    std::string summary() const;
    std::string passengerFields(const Passenger& p) const;

    BookingEngine& engine;
    std::string dataFile;
    bool running = true;
};

#endif
