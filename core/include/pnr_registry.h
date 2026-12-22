#ifndef PNR_REGISTRY_H
#define PNR_REGISTRY_H

#include "passenger.h"
#include <memory>
#include <random>
#include <string>
#include <unordered_map>

// Owns every passenger and finds them by PNR in O(1) on average, using
// std::unordered_map. The list and the two queues only hold pointers to
// passengers stored here, and those pointers stay valid when the map grows.
class PNRRegistry {
public:
    PNRRegistry() : rng(std::random_device{}()) {}

    // Stores the passenger under its PNR, making a new one if it has none.
    // Returns nullptr if that PNR is already in use.
    Passenger* add(Passenger p);

    Passenger* find(const std::string& pnr) const;
    bool remove(const std::string& pnr);
    int size() const { return static_cast<int>(passengers.size()); }

private:
    std::string newPNR();

    std::unordered_map<std::string, std::unique_ptr<Passenger>> passengers;
    std::mt19937 rng;
};

#endif
