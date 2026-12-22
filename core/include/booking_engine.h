#ifndef BOOKING_ENGINE_H
#define BOOKING_ENGINE_H

#include "confirmed_list.h"
#include "rac_manager.h"
#include "waitlist_manager.h"
#include "pnr_registry.h"
#include "passenger.h"
#include <string>
#include <vector>
#include <iostream>
#include <iomanip>
#include <deque>

class BookingEngine {
private:

    ConfirmedList* confirmedList;
    RACManager* racManager;
    WaitlistManager* waitlistManager;
    PNRRegistry* pnrRegistry;

    std::deque<Passenger> passengerStore;

    struct PromotionRecord {
        std::string pnr;
        std::string fromStatus;
        std::string toStatus;
        int berthNumber;
        int racSlot;
    };
    std::vector<PromotionRecord> lastPromotions;

public:

    BookingEngine(int totalBerths = 40);

    std::string bookTicket(const std::string& name, int age, char gender,
                           const std::string& preference);

    bool cancelTicket(const std::string& pnr);

    std::string getPNRStatus(const std::string& pnr);

    void printFullChart();

    Passenger* getPassenger(const std::string& pnr);

    void printAvailabilitySummary();

    void saveToFile(const std::string& filename);

    void loadFromFile(const std::string& filename);

    const std::vector<PromotionRecord>& getLastPromotions() const { return lastPromotions; }

    int getAvailableBerths() const;
    int getTotalBerths() const;
    int getRawTotalBerths() const;
    int getRACCount() const;
    int getRACCapacity() const;
    int getWLCount() const;
    int getWLCapacity() const;

    ConfirmedList* getConfirmedList() const;
    RACManager* getRACManager() const;
    WaitlistManager* getWaitlistManager() const;

    ~BookingEngine();
};

#endif
