/*
 * ============================================================================
 * FILE: booking_engine.cpp
 * DESCRIPTION: Implementation of BookingEngine - the central controller
 * 
 * KEY FEATURES:
 * 1. Priority-based booking for seniors and ladies
 * 2. Multi-level fallback: Confirmed → RAC → Waitlist
 * 3. Complex promotion chain on cancellation
 * 4. Comprehensive status tracking and logging
 * 
 * ============================================================================
 */

#include "../include/booking_engine.h"
#include <sstream>
#include <fstream>
#include <cstdlib>

// ============================================================================
// CONSTRUCTOR & DESTRUCTOR
// ============================================================================

/*
 * Constructor: Allocate all four data structures
 */
BookingEngine::BookingEngine(int totalBerths) {
    confirmedList = new ConfirmedList(totalBerths);
    racManager = new RACManager();
    waitlistManager = new WaitlistManager();
    pnrRegistry = new PNRRegistry();
    
    std::cerr << "[BookingEngine] Initialized with " << totalBerths 
              << " confirmed berths, 18 RAC slots, 10 WL slots\n";
}

/*
 * Destructor: Free all four data structures
 * Note: Each destructor is responsible for cleaning its own data
 */
BookingEngine::~BookingEngine() {
    delete confirmedList;
    delete racManager;
    delete waitlistManager;
    delete pnrRegistry;
    std::cerr << "[BookingEngine] Destructor: Engine cleaned\n";
}

// ============================================================================
// GETTERS
// ============================================================================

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

// ============================================================================
// BOOKING LOGIC
// ============================================================================

/*
 * bookTicket(): Main booking method with priority logic and fallback
 */
std::string BookingEngine::bookTicket(const std::string& name, int age, 
                                       char gender, const std::string& preference) {
    // ──────────────────────────────────────────────────────────────────
    // STEP 1: Create passenger object with given details
    // Store in passengerStore to ensure pointer remains valid
    // ──────────────────────────────────────────────────────────────────
    passengerStore.push_back(Passenger(name, age, gender, preference));
    Passenger* passenger = &passengerStore.back();
    
    // ──────────────────────────────────────────────────────────────────
    // STEP 2: Determine if passenger has priority for LOWER berth
    // Priority: seniors (age >= 60) OR ladies (gender == 'F')
    // ──────────────────────────────────────────────────────────────────
    bool hasPriority = (age >= 60) || (gender == 'F');

    // ──────────────────────────────────────────────────────────────────
    // STEP 3: Try to book CONFIRMED berth
    // ──────────────────────────────────────────────────────────────────
    if (confirmedList->hasAvailability()) {
        // Priority passengers (seniors/ladies) get LOWER tried first.
        // If no LOWER is available we fall back to their original stated preference,
        // then to any available berth — we do NOT forcibly overwrite their preference.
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
            // LOWER unavailable — restore original preference and fall through
            passenger->preference = originalPreference;
        }

        // Attempt berth assignment with stated preference (or any available)
        Berth* assignedBerth = confirmedList->assignBerth(*passenger);
        
        if (assignedBerth != nullptr) {
            // SUCCESS: Berth assigned
            // Now register in PNR registry (which generates unique PNR)
            pnrRegistry->registerPassenger(*passenger);
            
            std::cerr << "[BookingEngine] ✓ CONFIRMED | " << name 
                      << " → Berth #" << assignedBerth->berthNumber 
                      << " (PNR: " << passenger->pnr << ")\n";
            
            return passenger->pnr;  // Return the generated PNR
        }
    }

    // ──────────────────────────────────────────────────────────────────
    // STEP 4: If confirmed full, try RAC
    // ──────────────────────────────────────────────────────────────────
    if (!racManager->isFull()) {
        // Enqueue to RAC (passes reference to stored passenger)
        if (racManager->enqueue(*passenger)) {
            // Register in PNR registry
            pnrRegistry->registerPassenger(*passenger);
            
            std::cerr << "[BookingEngine] ✓ RAC | " << name 
                      << " → RAC Slot #" << passenger->racSlot 
                      << " (PNR: " << passenger->pnr << ")\n";
            
            return passenger->pnr;
        }
    }

    // ──────────────────────────────────────────────────────────────────
    // STEP 5: If RAC full, try Waitlist
    // ──────────────────────────────────────────────────────────────────
    if (!waitlistManager->isFull()) {
        // Enqueue to Waitlist (passes reference to stored passenger)
        if (waitlistManager->enqueue(*passenger)) {
            // Register in PNR registry
            pnrRegistry->registerPassenger(*passenger);
            
            std::cerr << "[BookingEngine] ✓ WAITLIST | " << name
                      << " → WL Position #" << (passenger->wlPosition + 1) 
                      << " (PNR: " << passenger->pnr << ")\n";
            
            return passenger->pnr;
        }
    }
    
    // ──────────────────────────────────────────────────────────────────
    // STEP 6: All lists full - booking failed
    // ──────────────────────────────────────────────────────────────────
    std::cerr << "[BookingEngine] ✗ BOOKING_FAILED | " << name 
              << " - All queues full\n";
    
    return "BOOKING_FAILED";
}

// ============================================================================
// CANCELLATION LOGIC WITH PROMOTION CHAIN
// ============================================================================

/*
 * cancelTicket(): Handle cancellation with full promotion chain
 * 
 * This is the most complex function - it must handle three different
 * cancellation scenarios with cascade promotions.
 */
bool BookingEngine::cancelTicket(const std::string& pnr) {
    // Clear promotions from any previous cancellation
    lastPromotions.clear();

    // ──────────────────────────────────────────────────────────────────
    // STEP 1: Look up passenger in registry
    // ──────────────────────────────────────────────────────────────────
    Passenger* passenger = pnrRegistry->lookup(pnr);
    
    if (passenger == nullptr) {
        std::cerr << "[BookingEngine] ✗ Cancellation failed: PNR " << pnr 
                  << " not found\n";
        return false;
    }
    
    std::cerr << "[BookingEngine] Processing cancellation for: " 
              << passenger->name << " (PNR: " << pnr << ")\n";
    
    // ──────────────────────────────────────────────────────────────────
    // STEP 2: Handle based on passenger's current status
    // ──────────────────────────────────────────────────────────────────
    
    if (passenger->status == PassengerStatus::CONFIRMED) {
        // ════════════════════════════════════════════════════════════════
        // CANCELLATION CASE 1: CONFIRMED PASSENGER
        // ════════════════════════════════════════════════════════════════
        std::cerr << "\n  [STEP 1] CONFIRMED cancellation → Release berth #" 
                  << passenger->berthNumber << "\n";
        
        // 1a. Release the berth from confirmed list
        int releasedBerthNumber = passenger->berthNumber;
        confirmedList->releaseBerth(releasedBerthNumber);
        std::cerr << "  [STEP 1] ✓ Berth #" << releasedBerthNumber 
                  << " released and marked AVAILABLE\n";
        
        // 1b. PROMOTION CHAIN: Check if RAC has passengers
        if (!racManager->isEmpty()) {
            std::cerr << "\n  [STEP 2] RAC queue not empty → Promote front RAC\n";
            
            // Dequeue first RAC passenger
            Passenger* racPassenger = racManager->dequeue();
            
            if (racPassenger != nullptr) {
                std::cerr << "  [STEP 2] Dequeued: " << racPassenger->name 
                          << " from RAC Slot #" << racPassenger->racSlot << "\n";
                
                // Assign the freed confirmed berth to RAC passenger
                std::cerr << "  [STEP 2] Assigning berth #" << releasedBerthNumber 
                          << " (from released confirmed) to RAC passenger\n";
                
                // Assign the exact berth that was freed (not just any available berth)
                confirmedList->assignBerth(releasedBerthNumber, *racPassenger);
                racPassenger->status = PassengerStatus::CONFIRMED;
                racPassenger->berthNumber = releasedBerthNumber;

                lastPromotions.push_back({racPassenger->pnr, "RAC", "CONFIRMED",
                                          releasedBerthNumber, -1});

                std::cerr << "  [STEP 2] ✓ " << racPassenger->name
                          << " promoted to CONFIRMED (Berth #"
                          << racPassenger->berthNumber << ")\n";

                // 1c. Now check if WL has passengers to promote to RAC
                if (!waitlistManager->isEmpty()) {
                    std::cerr << "\n  [STEP 3] Waitlist queue not empty → Promote front WL to RAC\n";
                    
                    // Dequeue first WL passenger
                    Passenger* wlPassenger = waitlistManager->dequeue();
                    
                    if (wlPassenger != nullptr) {
                        std::cerr << "  [STEP 3] Dequeued: " << wlPassenger->name 
                                  << " from WL Position #" << (wlPassenger->wlPosition + 1) << "\n";
                        
                        // Enqueue into RAC
                        std::cerr << "  [STEP 3] Enqueueing to RAC\n";
                        racManager->enqueue(*wlPassenger);

                        lastPromotions.push_back({wlPassenger->pnr, "WAITLIST", "RAC",
                                                  -1, wlPassenger->racSlot});

                        std::cerr << "  [STEP 3] ✓ " << wlPassenger->name
                                  << " promoted to RAC (Slot #"
                                  << wlPassenger->racSlot << ")\n";

                        // Update WL positions for all remaining passengers
                        waitlistManager->updateWLPositions();
                        std::cerr << "  [STEP 3] ✓ Remaining WL positions renumbered\n";
                    }
                }
            }
        } else {
            std::cerr << "  [STEP 2] RAC queue is empty → No RAC promotions\n";

            // 1d. Even if RAC empty, check WL → promote directly to RAC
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
        // ════════════════════════════════════════════════════════════════
        // CANCELLATION CASE 2: RAC PASSENGER
        // ════════════════════════════════════════════════════════════════
        std::cerr << "\n  [STEP 1] RAC cancellation → Remove from RAC Slot #" 
                  << passenger->racSlot << "\n";
        
        // Remove the passenger from their RAC slot
        racManager->removeBySlot(passenger->racSlot);
        std::cerr << "  [STEP 1] ✓ RAC passenger removed from slot\n";
        
        // 2b. Check if WL has passengers to promote to RAC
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
        // ════════════════════════════════════════════════════════════════
        // CANCELLATION CASE 3: WAITLIST PASSENGER
        // ════════════════════════════════════════════════════════════════
        std::cerr << "\n  [STEP 1] WAITLIST cancellation → Remove from WL Position #" 
                  << (passenger->wlPosition + 1) << "\n";
        
        // Remove the passenger from their WL position
        waitlistManager->removeByPosition(passenger->wlPosition);
        std::cerr << "  [STEP 1] ✓ WL passenger removed and positions renumbered\n";
    }
    
    // ──────────────────────────────────────────────────────────────────
    // STEP 3: Mark passenger as CANCELLED and remove from registry
    // ──────────────────────────────────────────────────────────────────
    std::cerr << "\n  [FINAL] Marking passenger status as CANCELLED\n";
    passenger->status = PassengerStatus::CANCELLED;
    
    std::cerr << "  [FINAL] Removing from PNR registry\n";
    pnrRegistry->remove(pnr);
    
    std::cerr << "\n[BookingEngine] ✓ Cancellation complete: " 
              << passenger->name << " (PNR: " << pnr << ")\n";
    
    return true;
}

// ============================================================================
// STATUS & DISPLAY METHODS
// ============================================================================

/*
 * getPNRStatus(): Return formatted status for a passenger
 */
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

/*
 * getPassenger(): Return Passenger pointer for a PNR
 */
Passenger* BookingEngine::getPassenger(const std::string& pnr) {
    return pnrRegistry->lookup(pnr);
}

/*
 * printFullChart(): Print comprehensive train chart
 */
void BookingEngine::printFullChart() {
    std::cout << "\n╔════════════════════════════════════════════════════════════╗\n";
    std::cout << "║              FULL TRAIN CHART (BOOKING ENGINE)              ║\n";
    std::cout << "╚════════════════════════════════════════════════════════════╝\n\n";
    
    // Print confirmed berths
    std::cout << "CONFIRMED BERTHS (DoublyLinkedList):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    confirmedList->printChart();
    
    std::cout << "\n";
    
    // Print RAC passengers
    std::cout << "RAC PASSENGERS (CircularQueue):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    if (racManager->getCount() == 0) {
        std::cout << "(RAC queue is empty)\n";
    } else {
        racManager->printRAC();
    }
    
    std::cout << "\n";
    
    // Print Waitlist passengers
    std::cout << "WAITING LIST PASSENGERS (LinearQueue):\n";
    std::cout << "──────────────────────────────────────────────────────────────\n";
    if (waitlistManager->getCount() == 0) {
        std::cout << "(Waitlist is empty)\n";
    } else {
        waitlistManager->printWaitlist();
    }
    
    std::cout << "\n";
}

/*
 * printAvailabilitySummary(): Single-line summary of system availability
 */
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

/*
 * saveToFile(): Persist all bookings to CSV file
 * Format: pnr,name,age,gender,preference,status,berthNumber,racSlot,wlPosition
 */
void BookingEngine::saveToFile(const std::string& filename) {
    std::ofstream file(filename);
    if (!file.is_open()) {
        std::cerr << "[BookingEngine] Failed to open file for saving: " << filename << "\n";
        return;
    }
    
    int saved = 0;
    
    // Helper: write a CSV row. Name is double-quoted to handle commas within names.
    auto writeRow = [&](Passenger* p, const std::string& status,
                        int berthNum, int racSlot, int wlPos) {
        file << p->pnr << ","
             << "\"" << p->name << "\","   // quoted to survive commas in names
             << p->age << ","
             << p->gender << ","
             << p->preference << ","
             << status << ","
             << berthNum << ","
             << racSlot << ","
             << wlPos << "\n";
    };

    // Save confirmed passengers from ConfirmedList (berths 1-32, SIDE_LOWER excluded)
    for (int i = 1; i <= confirmedList->getTotalBerths(); i++) {
        Passenger* p = confirmedList->getPassenger(i);
        if (p != nullptr && p->status == PassengerStatus::CONFIRMED) {
            writeRow(p, "CONFIRMED", p->berthNumber, -1, -1);
            saved++;
        }
    }

    // Save RAC passengers
    Passenger** racPassengers = racManager->getPassengers();
    int racCount = racManager->getCount();
    for (int i = 0; i < racCount; i++) {
        if (racPassengers[i] != nullptr) {
            Passenger* p = racPassengers[i];
            writeRow(p, "RAC", -1, p->racSlot, -1);
            saved++;
        }
    }

    // Save waitlist passengers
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

/*
 * loadFromFile(): Restore bookings from CSV file
 * Reconstructs passenger objects and re-assigns to lists without generating new PNRs
 */
void BookingEngine::loadFromFile(const std::string& filename) {
    std::ifstream file(filename);
    if (!file.is_open()) {
        std::cerr << "[BookingEngine] No saved bookings file found: " << filename << " (first run)\n";
        return;
    }
    
    // Clear passengerStore before loading to avoid dangling pointers from reallocation
    passengerStore.clear();
    // std::deque guarantees stable references on push_back — no reserve needed
    
    std::string line;
    int loaded = 0;
    
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        
        // Parse CSV: pnr,"name",age,gender,preference,status,berthNumber,racSlot,wlPosition
        // Name is double-quoted to support commas within names.
        std::istringstream iss(line);
        std::string pnr, name, ageStr, gender, preference, status, berthStr, racStr, wlStr;

        // Split by comma
        if (!std::getline(iss, pnr, ',')) continue;

        // Name field: may be quoted ("Last, First") — handle both quoted and unquoted
        if (iss.peek() == '"') {
            iss.get();  // consume opening quote
            if (!std::getline(iss, name, '"')) continue;  // read until closing quote
            iss.get();  // consume the comma after the closing quote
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
            
            // Create passenger object in persistent storage (fixes dangling pointer bug)
            passengerStore.push_back(Passenger(name, age, genderChar, preference));
            Passenger* p = &passengerStore.back();
            p->pnr = pnr;
            
            // Re-assign based on status (without calling bookTicket() which generates new PNRs)
            if (status == "CONFIRMED") {
                int berthNum = std::stoi(berthStr);
                p->status = PassengerStatus::CONFIRMED;
                p->berthNumber = berthNum;
                p->racSlot = -1;
                p->wlPosition = -1;
                
                // Directly assign to confirmed list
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
                
                // Enqueue to RAC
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
                
                // Enqueue to waitlist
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

