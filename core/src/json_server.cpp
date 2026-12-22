#include "json_server.h"
#include <cstdlib>
#include <iostream>
#include <sstream>

namespace {

std::string quote(const std::string& s) {
    std::string out = "\"";
    for (char c : s) {
        if (c == '"' || c == '\\') out += '\\';
        out += static_cast<unsigned char>(c) < 0x20 ? ' ' : c;
    }
    return out + "\"";
}

std::string error(const std::string& message) {
    return "{\"success\":false,\"error\":" + quote(message) + "}";
}

// Reads a string that starts at line[i] == '"' and leaves i after the closing
// quote. Control characters become spaces, since names are single-line text.
std::string readString(const std::string& line, size_t& i) {
    std::string out;
    for (++i; i < line.size() && line[i] != '"'; ++i) {
        if (line[i] != '\\' || i + 1 >= line.size()) {
            out += line[i];
            continue;
        }
        char escaped = line[++i];
        if (escaped == 'u') {
            i += 4;
            out += ' ';
        } else if (std::string("nrtbf").find(escaped) != std::string::npos) {
            out += ' ';
        } else {
            out += escaped;
        }
    }
    ++i;
    return out;
}

// Commands are flat objects with string and number values, so this covers just
// that and is not a general JSON parser.
std::map<std::string, std::string> parseFlatObject(const std::string& line) {
    std::map<std::string, std::string> fields;
    size_t i = line.find('{');
    if (i == std::string::npos) return fields;
    ++i;
    while ((i = line.find('"', i)) != std::string::npos) {
        std::string key = readString(line, i);
        i = line.find_first_not_of(" :", i);
        if (i == std::string::npos) break;
        if (line[i] == '"') {
            fields[key] = readString(line, i);
        } else {
            size_t end = line.find_first_of(",}", i);
            fields[key] = line.substr(i, end - i);
            i = end;
        }
        if (i >= line.size()) break;
    }
    return fields;
}

std::string get(const std::map<std::string, std::string>& fields, const std::string& key) {
    auto it = fields.find(key);
    return it == fields.end() ? "" : it->second;
}

}  // namespace

JsonServer::JsonServer(BookingEngine& e, std::string file)
    : engine(e), dataFile(std::move(file)) {
    int loaded = engine.load(dataFile);
    std::cerr << "Loaded " << loaded << " bookings from " << dataFile << "\n";
}

void JsonServer::run() {
    std::string line;
    while (running && std::getline(std::cin, line)) {
        if (!line.empty()) std::cout << handle(line) << std::endl;
    }
}

std::string JsonServer::handle(const std::string& line) {
    Fields in = parseFlatObject(line);
    std::string action = get(in, "action");

    if (action == "BOOK") return book(in);
    if (action == "CANCEL") return cancel(in);
    if (action == "STATUS") return status(in);
    if (action == "CHART") return chart();
    if (action == "SUMMARY") return summary();
    if (action == "RESET") {
        engine.reset();
        if (!engine.save(dataFile)) std::cerr << "Could not write " << dataFile << "\n";
        return "{\"success\":true,\"message\":\"All bookings cleared\"}";
    }
    if (action == "EXIT") {
        running = false;
        return "{\"success\":true,\"message\":\"Engine stopping\"}";
    }
    return error("Unknown action: " + action);
}

std::string JsonServer::book(const Fields& in) {
    std::string name = get(in, "name");
    std::string gender = get(in, "gender");
    int age = std::atoi(get(in, "age").c_str());
    if (name.empty() || age < 1 || age > 120) return error("A name and an age from 1 to 120 are required");
    if (gender != "M" && gender != "F") return error("Gender must be M or F");

    const Passenger* p = engine.book(name, age, gender[0], get(in, "preference"),
                                     std::atoi(get(in, "berthNumber").c_str()));
    if (p == nullptr) return error("All berths, RAC places and waiting list places are full");
    if (!engine.save(dataFile)) std::cerr << "Could not write " << dataFile << "\n";
    return "{\"success\":true," + passengerFields(*p) + "}";
}

std::string JsonServer::cancel(const Fields& in) {
    CancelResult result = engine.cancel(get(in, "pnr"));
    if (!result.found) return error("PNR not found");
    if (!engine.save(dataFile)) std::cerr << "Could not write " << dataFile << "\n";

    std::ostringstream out;
    out << "{\"success\":true,\"message\":\"Ticket cancelled\",\"promotions\":[";
    const char* comma = "";
    for (const Promotion& move : result.promotions) {
        out << comma << "{\"fromStatus\":\"" << toString(move.from) << "\",\"toStatus\":\""
            << toString(move.to) << "\"," << passengerFields(*move.passenger) << "}";
        comma = ",";
    }
    out << "]}";
    return out.str();
}

std::string JsonServer::status(const Fields& in) const {
    const Passenger* p = engine.find(get(in, "pnr"));
    if (p == nullptr) return error("PNR not found");
    return "{\"success\":true,\"passenger\":{" + passengerFields(*p) + "}}";
}

std::string JsonServer::passengerFields(const Passenger& p) const {
    std::ostringstream out;
    out << "\"pnr\":" << quote(p.pnr) << ",\"name\":" << quote(p.name) << ",\"age\":" << p.age
        << ",\"gender\":\"" << p.gender << "\",\"status\":\"" << toString(p.status) << "\"";
    switch (p.status) {
        case PassengerStatus::CONFIRMED:
            out << ",\"berthNumber\":" << p.berthNumber << ",\"berthType\":\""
                << toString(engine.berths().find(p.berthNumber)->type) << "\"";
            break;
        case PassengerStatus::RAC:
            out << ",\"racSlot\":" << p.racSlot
                << ",\"racPosition\":" << engine.rac().positionOf(p);
            break;
        case PassengerStatus::WAITLIST:
            out << ",\"wlPosition\":" << p.wlPosition + 1;
            break;
    }
    return out.str();
}

std::string JsonServer::chart() const {
    std::ostringstream out;
    const char* comma = "";
    out << "{\"success\":true,\"confirmed\":[";
    for (const BerthNode* node = engine.berths().first(); node != nullptr; node = node->next) {
        const Berth& berth = node->berth;
        if (berth.type == BerthType::SIDE_LOWER) continue;
        out << comma << "{";
        if (berth.isFree()) {
            out << "\"berthNumber\":" << berth.number << ",\"berthType\":\""
                << toString(berth.type) << "\",\"occupied\":false}";
        } else {
            out << "\"occupied\":true," << passengerFields(*berth.occupant) << "}";
        }
        comma = ",";
    }

    comma = "";
    out << "],\"rac\":[";
    for (int i = 0; i < engine.rac().size(); ++i) {
        out << comma << "{" << passengerFields(*engine.rac().at(i)) << "}";
        comma = ",";
    }

    comma = "";
    out << "],\"waitlist\":[";
    for (int i = 0; i < engine.waitlist().size(); ++i) {
        out << comma << "{" << passengerFields(*engine.waitlist().at(i)) << "}";
        comma = ",";
    }

    out << "],\"stats\":{\"confirmedOccupied\":" << engine.berths().occupied()
        << ",\"confirmedTotal\":" << engine.berths().capacity()
        << ",\"racOccupied\":" << engine.rac().size()
        << ",\"racTotal\":" << RACManager::CAPACITY
        << ",\"wlOccupied\":" << engine.waitlist().size()
        << ",\"wlTotal\":" << WaitlistManager::CAPACITY << "}}";
    return out.str();
}

std::string JsonServer::summary() const {
    std::ostringstream out;
    out << "{\"success\":true,\"availableBerths\":" << engine.berths().available()
        << ",\"racOccupied\":" << engine.rac().size()
        << ",\"racTotal\":" << RACManager::CAPACITY
        << ",\"wlOccupied\":" << engine.waitlist().size()
        << ",\"wlTotal\":" << WaitlistManager::CAPACITY
        << ",\"totalCapacity\":" << engine.berths().capacity() << "}";
    return out.str();
}
