#ifndef BOOKING_ENGINE_H
#define BOOKING_ENGINE_H

#include "confirmed_list.h"
#include "pnr_registry.h"
#include "rac_manager.h"
#include "waitlist_manager.h"
#include <string>
#include <vector>

// One passenger moving up after a cancellation.
struct Promotion {
    const Passenger* passenger;
    PassengerStatus from;
    PassengerStatus to;
};

struct CancelResult {
    bool found = false;
    std::vector<Promotion> promotions;  // in the order they happened
};

class BookingEngine {
public:
    // Fills a confirmed berth first, then RAC, then the waiting list.
    // A berth number asks for one particular berth; if it is taken, the
    // passenger is placed as usual. Returns nullptr when all three are full.
    const Passenger* book(const std::string& name, int age, char gender,
                          const std::string& preference, int berthNumber = 0);

    // Removes the ticket and moves people up: the first RAC passenger takes
    // the freed berth, and the first waiting passenger takes the RAC place.
    CancelResult cancel(const std::string& pnr);

    const Passenger* find(const std::string& pnr) const { return registry.find(pnr); }
    void reset();

    // Bookings are kept as CSV, one passenger per line, queues in line order.
    bool save(const std::string& filename) const;
    int load(const std::string& filename);  // replaces all bookings, returns how many

    const ConfirmedList& berths() const { return *confirmed; }
    const RACManager& rac() const { return racQueue; }
    const WaitlistManager& waitlist() const { return waitQueue; }

private:
    bool place(Passenger& p, int berthNumber);
    void promoteToBerth(int berthNumber, std::vector<Promotion>& promotions);
    void promoteToRAC(std::vector<Promotion>& promotions);

    PNRRegistry registry;
    std::unique_ptr<ConfirmedList> confirmed = std::make_unique<ConfirmedList>();
    RACManager racQueue;
    WaitlistManager waitQueue;
};

#endif
