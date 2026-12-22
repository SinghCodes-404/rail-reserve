#ifndef BERTH_H
#define BERTH_H

#include "passenger.h"
#include <string>

inline std::string berthTypeToString(BerthType t);

struct Berth {
    int berthNumber;
    BerthType type;
    bool isOccupied;
    Passenger* occupant;

    Berth()
        : berthNumber(0), type(BerthType::LOWER),
          isOccupied(false), occupant(nullptr) {}

    Berth(int num, BerthType t)
        : berthNumber(num), type(t),
          isOccupied(false), occupant(nullptr) {}

    Berth(int num, BerthType t, Passenger* occ)
        : berthNumber(num), type(t),
          isOccupied(occ != nullptr), occupant(occ) {}

    void display() const {
        std::string typeStr = berthTypeToString(type);
        std::cout << "Berth #" << berthNumber << " (" << typeStr << ") - ";
        if (isOccupied && occupant) {
            std::cout << "OCCUPIED by " << occupant->name;
        } else {
            std::cout << "EMPTY";
        }
        std::cout << std::endl;
    }
};

inline std::string berthTypeToString(BerthType t) {
    switch (t) {
        case BerthType::LOWER:
            return "LOWER";
        case BerthType::MIDDLE:
            return "MIDDLE";
        case BerthType::UPPER:
            return "UPPER";
        case BerthType::SIDE_LOWER:
            return "SIDE_LOWER";
        default:
            return "UNKNOWN";
    }
}

#endif
