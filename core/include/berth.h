#ifndef BERTH_H
#define BERTH_H

#include "passenger.h"

struct Berth {
    int number;
    BerthType type;
    Passenger* occupant = nullptr;  // not owned; nullptr means the berth is free

    bool isFree() const { return occupant == nullptr; }
};

#endif
