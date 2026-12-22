#ifndef PNR_REGISTRY_H
#define PNR_REGISTRY_H

#include "passenger.h"
#include <unordered_map>
#include <string>
#include <iostream>

class PNRRegistry {
private:

    std::unordered_map<std::string, Passenger*> registry;

    int totalRegistered;

    std::string generateUniquePNR();

public:

    PNRRegistry();

    std::string registerPassenger(Passenger& p);

    Passenger* lookup(const std::string& pnr) const;

    bool remove(const std::string& pnr);

    void printAll() const;

    int getTotalRegistered() const;

    ~PNRRegistry();

    bool insertWithPNR(const std::string& pnr, Passenger* passenger);
};

#endif
