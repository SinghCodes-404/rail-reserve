#include "pnr_registry.h"

std::string PNRRegistry::newPNR() {
    std::uniform_int_distribution<int> sixDigits(100000, 999999);
    std::string pnr;
    do {
        pnr = std::to_string(sixDigits(rng));
    } while (passengers.count(pnr) > 0);
    return pnr;
}

Passenger* PNRRegistry::add(Passenger p) {
    if (p.pnr.empty()) p.pnr = newPNR();
    if (passengers.count(p.pnr) > 0) return nullptr;
    auto& slot = passengers[p.pnr];
    slot = std::make_unique<Passenger>(std::move(p));
    return slot.get();
}

Passenger* PNRRegistry::find(const std::string& pnr) const {
    auto it = passengers.find(pnr);
    return it == passengers.end() ? nullptr : it->second.get();
}

bool PNRRegistry::remove(const std::string& pnr) {
    return passengers.erase(pnr) > 0;
}
