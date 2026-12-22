#include "booking_engine.h"
#include <cstdio>
#include <fstream>
#include <stdexcept>

namespace {

BerthType parseBerthType(const std::string& s) {
    if (s == "MIDDLE") return BerthType::MIDDLE;
    if (s == "UPPER") return BerthType::UPPER;
    return BerthType::LOWER;
}

// Women and passengers aged 60 or over are offered a lower berth first.
bool hasLowerBerthPriority(const Passenger& p) {
    return p.age >= 60 || p.gender == 'F';
}

std::string quoteCSV(const std::string& s) {
    std::string out = "\"";
    for (char c : s) {
        if (c == '"') out += '"';
        out += c;
    }
    return out + "\"";
}

std::vector<std::string> splitCSV(const std::string& line) {
    std::vector<std::string> fields(1);
    bool quoted = false;
    for (size_t i = 0; i < line.size(); ++i) {
        char c = line[i];
        if (quoted && c == '"' && i + 1 < line.size() && line[i + 1] == '"') {
            fields.back() += '"';
            ++i;
        } else if (c == '"') {
            quoted = !quoted;
        } else if (c == ',' && !quoted) {
            fields.emplace_back();
        } else if (c != '\r') {
            fields.back() += c;
        }
    }
    return fields;
}

}  // namespace

bool BookingEngine::place(Passenger& p, int berthNumber) {
    if (berthNumber > 0 && confirmed->assignNumber(p, berthNumber) != nullptr) return true;
    if (confirmed->available() > 0) {
        BerthType wanted = parseBerthType(p.preference);
        if (hasLowerBerthPriority(p) && confirmed->hasFree(BerthType::LOWER)) {
            wanted = BerthType::LOWER;
        }
        return confirmed->assign(p, wanted) != nullptr;
    }
    return racQueue.enqueue(p) || waitQueue.enqueue(p);
}

const Passenger* BookingEngine::book(const std::string& name, int age, char gender,
                                     const std::string& preference, int berthNumber) {
    Passenger details;
    details.name = name;
    details.age = age;
    details.gender = gender;
    details.preference = preference;

    Passenger* p = registry.add(details);
    if (!place(*p, berthNumber)) {
        registry.remove(p->pnr);
        return nullptr;
    }
    return p;
}

CancelResult BookingEngine::cancel(const std::string& pnr) {
    CancelResult result;
    Passenger* p = registry.find(pnr);
    if (p == nullptr) return result;
    result.found = true;

    switch (p->status) {
        case PassengerStatus::CONFIRMED:
            confirmed->release(p->berthNumber);
            promoteToBerth(p->berthNumber, result.promotions);
            break;
        case PassengerStatus::RAC:
            racQueue.remove(p->racSlot);
            promoteToRAC(result.promotions);
            break;
        case PassengerStatus::WAITLIST:
            waitQueue.remove(p->wlPosition);
            break;
    }

    registry.remove(pnr);
    return result;
}

void BookingEngine::promoteToBerth(int berthNumber, std::vector<Promotion>& promotions) {
    Passenger* next = racQueue.dequeue();
    if (next == nullptr) return;
    confirmed->assignNumber(*next, berthNumber);
    promotions.push_back({next, PassengerStatus::RAC, PassengerStatus::CONFIRMED});

    promoteToRAC(promotions);  // the RAC place that just opened up
}

void BookingEngine::promoteToRAC(std::vector<Promotion>& promotions) {
    Passenger* next = waitQueue.dequeue();
    if (next == nullptr) return;
    racQueue.enqueue(*next);
    promotions.push_back({next, PassengerStatus::WAITLIST, PassengerStatus::RAC});
}

void BookingEngine::reset() {
    confirmed = std::make_unique<ConfirmedList>();
    racQueue = RACManager();
    waitQueue = WaitlistManager();
    registry = PNRRegistry();
}

bool BookingEngine::save(const std::string& filename) const {
    // Write a new file and swap it in, so a crash cannot leave half a file.
    const std::string temp = filename + ".tmp";
    {
        std::ofstream file(temp);
        auto write = [&file](const Passenger& p, int berth, int racSlot, int wlPosition) {
            file << p.pnr << ',' << quoteCSV(p.name) << ',' << p.age << ',' << p.gender << ','
                 << p.preference << ',' << toString(p.status) << ',' << berth << ','
                 << racSlot << ',' << wlPosition << '\n';
        };
        for (const BerthNode* node = confirmed->first(); node != nullptr; node = node->next) {
            if (!node->berth.isFree()) write(*node->berth.occupant, node->berth.number, -1, -1);
        }
        for (int i = 0; i < racQueue.size(); ++i) write(*racQueue.at(i), -1, i, -1);
        for (int i = 0; i < waitQueue.size(); ++i) write(*waitQueue.at(i), -1, -1, i);
        file.flush();
        if (!file) return false;
    }
    return std::rename(temp.c_str(), filename.c_str()) == 0;
}

int BookingEngine::load(const std::string& filename) {
    reset();
    std::ifstream file(filename);
    std::string line;
    while (std::getline(file, line)) {
        std::vector<std::string> f = splitCSV(line);
        if (f.size() < 9 || f[0].empty() || f[3].empty()) continue;

        Passenger details;
        int berthNumber = 0;
        try {
            details.age = std::stoi(f[2]);
            berthNumber = std::stoi(f[6]);
        } catch (const std::exception&) {
            continue;  // skip a damaged line, keep the rest
        }
        details.pnr = f[0];
        details.name = f[1];
        details.gender = f[3][0];
        details.preference = f[4];

        Passenger* p = registry.add(details);
        if (p == nullptr) continue;

        // The queues are saved in line order, so adding them again in file
        // order rebuilds the same line.
        bool placed = false;
        if (f[5] == "CONFIRMED") placed = confirmed->assignNumber(*p, berthNumber) != nullptr;
        else if (f[5] == "RAC") placed = racQueue.enqueue(*p);
        else if (f[5] == "WAITLIST") placed = waitQueue.enqueue(*p);
        if (!placed) registry.remove(p->pnr);
    }
    return registry.size();
}
