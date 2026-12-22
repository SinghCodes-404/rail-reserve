#include "../include/booking_engine.h"
#include <sstream>
#include <fstream>
#include <cstdlib>

BookingEngine::BookingEngine(int totalBerths) {
    confirmedList = new ConfirmedList(totalBerths);
    racManager = new RACManager();
    waitlistManager = new WaitlistManager();
    pnrRegistry = new PNRRegistry();

    std::cerr << "[BookingEngine] Initialized with " << totalBerths
              << " confirmed berths, 18 RAC slots, 10 WL slots\n";
}

BookingEngine::~BookingEngine() {
    delete confirmedList;
    delete racManager;
    delete waitlistManager;
    delete pnrRegistry;
    std::cerr << "[BookingEngine] Destructor: Engine cleaned\n";
}

int BookingEngine::getAvailableBerths() const { return confirmedList->getAvailableCount(); }
int BookingEngine::getTotalBerths() const { return confirmedList->getTotalBerths(); }
int BookingEngine::getRawTotalBerths() const { return confirmedList->getRawTotalBerths(); }
int BookingEngine::getRACCount() const { return racManager->getCount(); }
int BookingEngine::getRACCapacity() const { return racManager->getCapacity(); }
int BookingEngine::getWLCount() const { return waitlistManager->getCount(); }
int BookingEngine::getWLCapacity() const { return waitlistManager->getCapacity(); }
ConfirmedList* BookingEngine::getConfirmedList() const { return confirmedList; }
RACManager* BookingEngine::getRACManager() const { return racManager; }
WaitlistManager* BookingEngine::getWaitlistManager() const { return waitlistManager; }

std::string BookingEngine::bookTicket(const std::string& name, int age,
                                       char gender, const std::string& preference) {
    passengerStore.push_back(Passenger(name, age, gender, preference));
    Passenger* passenger = &passengerStore.back();

    bool hasPriority = (age >= 60) || (gender == 'F');

    if (confirmedList->hasAvailability()) {
        if (hasPriority) {
            std::string originalPreference = passenger->preference;
            passenger->preference = "LOWER";
            Berth* assignedBerth = confirmedList->assignBerth(*passenger);
            if (assignedBerth != nullptr) {
                pnrRegistry->registerPassenger(*passenger);
                std::cerr << "[BookingEngine] ✓ CONFIRMED (priority→LOWER) | " << name
                          << " → Berth #" << assignedBerth->berthNumber
                          << " (PNR: " << passenger->pnr << ")\n";
                return passenger->pnr;
            }

            passenger->preference = originalPreference;
        }

        Berth* assignedBerth = confirmedList->assignBerth(*passenger);

        if (assignedBerth != nullptr) {
            pnrRegistry->registerPassenger(*passenger);

            std::cerr << "[BookingEngine] ✓ CONFIRMED | " << name
                      << " → Berth #" << assignedBerth->berthNumber
                      << " (PNR: " << passenger->pnr << ")\n";

            return passenger->pnr;
        }
    }

    if (!racManager->isFull()) {
        if (racManager->enqueue(*passenger)) {
            pnrRegistry->registerPassenger(*passenger);

            std::cerr << "[BookingEngine] ✓ RAC | " << name
                      << " → RAC Slot #" << passenger->racSlot
                      << " (PNR: " << passenger->pnr << ")\n";

            return passenger->pnr;
        }
    }

    if (!waitlistManager->isFull()) {
        if (waitlistManager->enqueue(*passenger)) {
            pnrRegistry->registerPassenger(*passenger);

            std::cerr << "[BookingEngine] ✓ WAITLIST | " << name
                      << " → WL Position #" << (passenger->wlPosition + 1)
                      << " (PNR: " << passenger->pnr << ")\n";

            return passenger->pnr;
        }
    }

    std::cerr << "[BookingEngine] ✗ BOOKING_FAILED | " << name
              << " - All queues full\n";

    return "BOOKING_FAILED";
}

bool BookingEngine::cancelTicket(const std::string& pnr) {
    lastPromotions.clear();

    Passenger* passenger = pnrRegistry->lookup(pnr);

    if (passenger == nullptr) {
        std::cerr << "[BookingEngine] ✗ Cancellation failed: PNR " << pnr
                  << " not found\n";
        return false;
    }

    std::cerr << "[BookingEngine] Processing cancellation for: "
              << passenger->name << " (PNR: " << pnr << ")\n";

    if (passenger->status == PassengerStatus::CONFIRMED) {
        std::cerr << "\n  [STEP 1] CONFIRMED cancellation → Release berth #"
                  << passenger->berthNumber << "\n";

        int releasedBerthNumber = passenger->berthNumber;
        confirmedList->releaseBerth(releasedBerthNumber);
        std::cerr << "  [STEP 1] ✓ Berth #" << releasedBerthNumber
                  << " released and marked AVAILABLE\n";

        if (!racManager->isEmpty()) {
            std::cerr << "\n  [STEP 2] RAC queue not empty → Promote front RAC\n";

            Passenger* racPassenger = racManager->dequeue();

            if (racPassenger != nullptr) {
                std::cerr << "  [STEP 2] Dequeued: " << racPassenger->name
                          << " from RAC Slot #" << racPassenger->racSlot << "\n";

                std::cerr << "  [STEP 2] Assigning berth #" << releasedBerthNumber
                          << " (from released confirmed) to RAC passenger\n";

                confirmedList->assignBerth(releasedBerthNumber, *racPassenger);
                racPassenger->status = PassengerStatus::CONFIRMED;
                racPassenger->berthNumber = releasedBerthNumber;

                lastPromotions.push_back({racPassenger->pnr, "RAC", "CONFIRMED",
                                          releasedBerthNumber, -1});

                std::cerr << "  [STEP 2] ✓ " << racPassenger->name
                          << " promoted to CONFIRMED (Berth #"
                          << racPassenger->berthNumber << ")\n";

                if (!waitlistManager->isEmpty()) {
                    std::cerr << "\n  [STEP 3] Waitlist queue not empty → Promote front WL to RAC\n";

                    Passenger* wlPassenger = waitlistManager->dequeue();

                    if (wlPassenger != nullptr) {
                        std::cerr << "  [STEP 3] Dequeued: " << wlPassenger->name
                                  << " from WL Position #" << (wlPassenger->wlPosition + 1) << "\n";

                        std::cerr << "  [STEP 3] Enqueueing to RAC\n";
                        racManager->enqueue(*wlPassenger);

                        lastPromotions.push_back({wlPassenger->pnr, "WAITLIST", "RAC",
                                                  -1, wlPassenger->racSlot});

                        std::cerr << "  [STEP 3] ✓ " << wlPassenger->name
                                  << " promoted to RAC (Slot #"
                                  << wlPassenger->racSlot << ")\n";

                        waitlistManager->updateWLPositions();
                        std::cerr << "  [STEP 3] ✓ Remaining WL positions renumbered\n";
                    }
                }
            }
        } else {
            std::cerr << "  [STEP 2] RAC queue is empty → No RAC promotions\n";

            if (!waitlistManager->isEmpty()) {
                std::cerr << "  [STEP 3] Waitlist queue not empty → Promote front WL to RAC\n";

                Passenger* wlPassenger = waitlistManager->dequeue();

                if (wlPassenger != nullptr) {
                    std::cerr << "  [STEP 3] Dequeued: " << wlPassenger->name
                              << " from WL Position #" << (wlPassenger->wlPosition + 1) << "\n";

                    racManager->enqueue(*wlPassenger);

                    lastPromotions.push_back({wlPassenger->pnr, "WAITLIST", "RAC",
                                              -1, wlPassenger->racSlot});

                    std::cerr << "  [STEP 3] ✓ " << wlPassenger->name
                              << " promoted to RAC (Slot #"
                              << wlPassenger->racSlot << ")\n";

                    waitlistManager->updateWLPositions();
                    std::cerr << "  [STEP 3] ✓ Remaining WL positions renumbered\n";
                }
            }
        }
    }
    else if (passenger->status == PassengerStatus::RAC) {
        std::cerr << "\n  [STEP 1] RAC cancellation → Remove from RAC Slot #"
                  << passenger->racSlot << "\n";

        racManager->removeBySlot(passenger->racSlot);
        std::cerr << "  [STEP 1] ✓ RAC passenger removed from slot\n";

        if (!waitlistManager->isEmpty()) {
            std::cerr << "\n  [STEP 2] Waitlist queue not empty → Promote front WL to RAC\n";

            Passenger* wlPassenger = waitlistManager->dequeue();

            if (wlPassenger != nullptr) {
                std::cerr << "  [STEP 2] Dequeued: " << wlPassenger->name
                          << " from WL Position #" << (wlPassenger->wlPosition + 1) << "\n";

                racManager->enqueue(*wlPassenger);

                lastPromotions.push_back({wlPassenger->pnr, "WAITLIST", "RAC",
                                          -1, wlPassenger->racSlot});

                std::cerr << "  [STEP 2] ✓ " << wlPassenger->name
                          << " promoted to RAC (Slot #"
                          << wlPassenger->racSlot << ")\n";

                waitlistManager->updateWLPositions();
                std::cerr << "  [STEP 2] ✓ Remaining WL positions renumbered\n";
            }
        } else {
            std::cerr << "  [STEP 2] Waitlist queue is empty → No WL promotions\n";
        }
    }
    else if (passenger->status == PassengerStatus::WAITLIST) {
        std::cerr << "\n  [STEP 1] WAITLIST cancellation → Remove from WL Position #"
                  << (passenger->wlPosition + 1) << "\n";

        waitlistManager->removeByPosition(passenger->wlPosition);
        std::cerr << "  [STEP 1] ✓ WL passenger removed and positions renumbered\n";
    }

    std::cerr << "\n  [FINAL] Marking passenger status as CANCELLED\n";
    passenger->status = PassengerStatus::CANCELLED;

    std::cerr << "  [FINAL] Removing from PNR registry\n";
    pnrRegistry->remove(pnr);

    std::cerr << "\n[BookingEngine] ✓ Cancellation complete: "
              << passenger->name << " (PNR: " << pnr << ")\n";

    return true;
}

std::string BookingEngine::getPNRStatus(const std::string& pnr) {
    Passenger* passenger = pnrRegistry->lookup(pnr);

    if (passenger == nullptr) {
        return "NOT_FOUND";
    }

    std::stringstream ss;

    switch (passenger->status) {
        case PassengerStatus::CONFIRMED:
            ss << "CONFIRMED | Berth #" << passenger->berthNumber
               << " (" << (passenger->preference) << ") | "
               << passenger->name << ", Age " << passenger->age;
            break;

        case PassengerStatus::RAC:
            ss << "RAC | Slot #" << passenger->racSlot << " | "
               << passenger->name << ", Age " << passenger->age;
            break;

        case PassengerStatus::WAITLIST:
            ss << "WAITLIST | Position #" << (passenger->wlPosition + 1) << " | "
               << passenger->name << ", Age " << passenger->age;
            break;

        case PassengerStatus::CANCELLED:
            ss << "CANCELLED | "
               << passenger->name;
            break;
    }

    return ss.str();
}

Passenger* BookingEngine::getPassenger(const std::string& pnr) {
    return pnrRegistry->lookup(pnr);
}

void BookingEngine::printFullChart() {
    std::cout << "\n╔════════════════════════════════════════════════════════════╗\n";
    std::cout << "║              FULL TRAIN CHART (BOOKING ENGINE)              ║\n";
    std::cout << "╚════════════════════════════════════════════════════════════╝\n\n";

    std::cout << "CONFIRMED BERTHS (DoublyLinkedList):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    confirmedList->printChart();

    std::cout << "\n";

    std::cout << "RAC PASSENGERS (CircularQueue):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    if (racManager->getCount() == 0) {
        std::cout << "(RAC queue is empty)\n";
    } else {
        racManager->printRAC();
    }

    std::cout << "\n";

    std::cout << "WAITING LIST PASSENGERS (LinearQueue):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    if (waitlistManager->getCount() == 0) {
        std::cout << "(Waitlist is empty)\n";
    } else {
        waitlistManager->printWaitlist();
    }

    std::cout << "\n";
}

void BookingEngine::printAvailabilitySummary() {
    int availableBerths = confirmedList->getAvailableCount();
    int racCount = racManager->getCount();
    int racCapacity = racManager->getCapacity();
    int wlCount = waitlistManager->getCount();
    int wlCapacity = waitlistManager->getCapacity();

    std::cout << "╔════════════════════════════════════════════════════════════╗\n";
    std::cout << "║          AVAILABILITY SUMMARY (BOOKING ENGINE)             ║\n";
    std::cout << "╚════════════════════════════════════════════════════════════╝\n\n";

    std::cout << "Available Confirmed Berths: " << std::setw(3) << availableBerths
              << " / " << confirmedList->getTotalBerths() << "\n";
    std::cout << "RAC Occupancy: " << std::setw(3) << racCount << " / "
              << racCapacity << " slots\n";
    std::cout << "Waitlist Occupancy: " << std::setw(3) << wlCount << " / "
              << wlCapacity << " slots\n";

    std::cout << "\n";
}

void BookingEngine::saveToFile(const std::string& filename) {
    std::ofstream file(filename);
    if (!file.is_open()) {
        std::cerr << "[BookingEngine] Failed to open file for saving: " << filename << "\n";
        return;
    }

    int saved = 0;

    auto writeRow = [&](Passenger* p, const std::string& status,
                        int berthNum, int racSlot, int wlPos) {
        file << p->pnr << ","
             << "\"" << p->name << "\","
             << p->age << ","
             << p->gender << ","
             << p->preference << ","
             << status << ","
             << berthNum << ","
             << racSlot << ","
             << wlPos << "\n";
    };

    for (int i = 1; i <= confirmedList->getTotalBerths(); i++) {
        Passenger* p = confirmedList->getPassenger(i);
        if (p != nullptr && p->status == PassengerStatus::CONFIRMED) {
            writeRow(p, "CONFIRMED", p->berthNumber, -1, -1);
            saved++;
        }
    }

    Passenger** racPassengers = racManager->getPassengers();
    int racCount = racManager->getCount();
    for (int i = 0; i < racCount; i++) {
        if (racPassengers[i] != nullptr) {
            Passenger* p = racPassengers[i];
            writeRow(p, "RAC", -1, p->racSlot, -1);
            saved++;
        }
    }

    Passenger** wlPassengers = waitlistManager->getPassengers();
    int wlCount = waitlistManager->getCount();
    for (int i = 0; i < wlCount; i++) {
        if (wlPassengers[i] != nullptr) {
            Passenger* p = wlPassengers[i];
            writeRow(p, "WAITLIST", -1, -1, p->wlPosition);
            saved++;
        }
    }

    file.close();
    std::cerr << "[BookingEngine] Saved " << saved << " bookings to " << filename << "\n";
}

void BookingEngine::loadFromFile(const std::string& filename) {
    std::ifstream file(filename);
    if (!file.is_open()) {
        std::cerr << "[BookingEngine] No saved bookings file found: " << filename << " (first run)\n";
        return;
    }

    passengerStore.clear();

    std::string line;
    int loaded = 0;

    while (std::getline(file, line)) {
        if (line.empty()) continue;

        std::istringstream iss(line);
        std::string pnr, name, ageStr, gender, preference, status, berthStr, racStr, wlStr;

        if (!std::getline(iss, pnr, ',')) continue;

        if (iss.peek() == '"') {
            iss.get();
            if (!std::getline(iss, name, '"')) continue;
            iss.get();
        } else {
            if (!std::getline(iss, name, ',')) continue;
        }
        if (!std::getline(iss, ageStr, ',')) continue;
        if (!std::getline(iss, gender, ',')) continue;
        if (!std::getline(iss, preference, ',')) continue;
        if (!std::getline(iss, status, ',')) continue;
        if (!std::getline(iss, berthStr, ',')) continue;
        if (!std::getline(iss, racStr, ',')) continue;
        if (!std::getline(iss, wlStr, ',')) continue;

        try {
            int age = std::stoi(ageStr);
            char genderChar = gender[0];

            passengerStore.push_back(Passenger(name, age, genderChar, preference));
            Passenger* p = &passengerStore.back();
            p->pnr = pnr;

            if (status == "CONFIRMED") {
                int berthNum = std::stoi(berthStr);
                p->status = PassengerStatus::CONFIRMED;
                p->berthNumber = berthNum;
                p->racSlot = -1;
                p->wlPosition = -1;

                confirmedList->assignBerth(berthNum, *p);
                Passenger* assignedP = confirmedList->getPassenger(berthNum);
                if (assignedP != nullptr) {
                    pnrRegistry->insertWithPNR(pnr, assignedP);
                    loaded++;
                }
            } else if (status == "RAC") {
                int racSlot = std::stoi(racStr);
                p->status = PassengerStatus::RAC;
                p->racSlot = racSlot;
                p->berthNumber = 0;
                p->wlPosition = -1;

                racManager->enqueue(*p);
                Passenger* racP = racManager->getPassengerByIndex(racSlot);
                if (racP != nullptr) {
                    pnrRegistry->insertWithPNR(pnr, racP);
                    loaded++;
                }
            } else if (status == "WAITLIST") {
                int wlPos = std::stoi(wlStr);
                p->status = PassengerStatus::WAITLIST;
                p->wlPosition = wlPos;
                p->berthNumber = 0;
                p->racSlot = -1;

                waitlistManager->enqueue(*p);
                Passenger* wlP = waitlistManager->getPassengerByIndex(wlPos);
                if (wlP != nullptr) {
                    pnrRegistry->insertWithPNR(pnr, wlP);
                    loaded++;
                }
            }
        } catch (const std::exception& e) {
            std::cerr << "[BookingEngine] Error parsing line: " << line << " - " << e.what() << "\n";
            continue;
        }
    }

    file.close();
    std::cerr << "[BookingEngine] Loaded " << loaded << " bookings from " << filename << "\n";
}
