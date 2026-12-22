#include "../include/pnr_registry.h"
#include <cstdlib>
#include <ctime>
#include <sstream>
#include <iomanip>

PNRRegistry::PNRRegistry()
    : totalRegistered(0) {
    srand(static_cast<unsigned int>(time(nullptr)));

    std::cerr << "[PNRRegistry] Initialized empty PNR registry" << std::endl;
}

PNRRegistry::~PNRRegistry() {
    std::cerr << "[PNRRegistry] Destructor: registry cleaned" << std::endl;
}

std::string PNRRegistry::generateUniquePNR() {
    std::string pnr;

    while (true) {
        int randomNum = 100000 + (rand() % 900000);

        std::ostringstream oss;
        oss << randomNum;
        pnr = oss.str();

        if (registry.find(pnr) == registry.end()) {
            return pnr;
        }

        std::cerr << "[PNRRegistry] PNR collision detected for " << pnr
                  << ", retrying..." << std::endl;
    }
}

std::string PNRRegistry::registerPassenger(Passenger& p) {
    std::string pnr = generateUniquePNR();

    p.pnr = pnr;

    registry[pnr] = &p;

    totalRegistered++;

    std::cerr << "[PNRRegistry] Registered " << p.name << " with PNR: "
              << pnr << " (Total: " << totalRegistered << ")" << std::endl;

    return pnr;
}

Passenger* PNRRegistry::lookup(const std::string& pnr) const {
    auto it = registry.find(pnr);

    if (it != registry.end()) {
        return it->second;
    } else {
        return nullptr;
    }
}

bool PNRRegistry::remove(const std::string& pnr) {
    size_t removed = registry.erase(pnr);

    if (removed > 0) {
        totalRegistered--;
        std::cerr << "[PNRRegistry] Removed PNR: " << pnr
                  << " from registry (Total: " << totalRegistered << ")" << std::endl;
        return true;
    } else {
        std::cerr << "[PNRRegistry] ERROR: PNR " << pnr << " not found in registry" << std::endl;
        return false;
    }
}

void PNRRegistry::printAll() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║              PNR REGISTRY (ALL REGISTERED PASSENGERS)       ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (registry.empty()) {
        std::cout << "Registry is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "Total Registered: " << totalRegistered << std::endl;
    std::cout << std::endl;

    for (const auto& entry : registry) {
        const std::string& pnr = entry.first;
        Passenger* passenger = entry.second;

        if (passenger) {
            std::cout << "PNR: " << pnr << " | Name: " << passenger->name
                      << " | Age: " << passenger->age << " | Gender: " << passenger->gender
                      << " | Status: ";

            switch (passenger->status) {
                case PassengerStatus::CONFIRMED:
                    std::cout << "CONFIRMED (Berth #" << passenger->berthNumber << ")";
                    break;
                case PassengerStatus::RAC:
                    std::cout << "RAC (Slot #" << passenger->racSlot << ")";
                    break;
                case PassengerStatus::WAITLIST:
                    std::cout << "WAITLIST (WL/#" << (passenger->wlPosition + 1) << ")";
                    break;
                case PassengerStatus::CANCELLED:
                    std::cout << "CANCELLED";
                    break;
                default:
                    std::cout << "UNKNOWN";
            }

            std::cout << std::endl;
        }
    }

    std::cout << std::endl;
}

int PNRRegistry::getTotalRegistered() const {
    return totalRegistered;
}

bool PNRRegistry::insertWithPNR(const std::string& pnr, Passenger* passenger) {
    if (passenger == nullptr) {
        return false;
    }

    if (registry.find(pnr) != registry.end()) {
        return false;
    }

    registry[pnr] = passenger;
    totalRegistered++;

    return true;
}
