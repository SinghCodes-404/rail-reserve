#ifndef PASSENGER_H
#define PASSENGER_H

#include <string>

enum class BerthType { LOWER, MIDDLE, UPPER, SIDE_LOWER };
enum class PassengerStatus { CONFIRMED, RAC, WAITLIST };

struct Passenger {
    std::string name;
    int age = 0;
    char gender = 'M';
    std::string preference;  // LOWER, MIDDLE or UPPER, as asked for at booking

    std::string pnr;
    PassengerStatus status = PassengerStatus::WAITLIST;

    // Only the field that matches the status is meaningful.
    int berthNumber = 0;  // CONFIRMED: 1-32
    int racSlot = -1;     // RAC: index in the circular array, not the place in line
    int wlPosition = -1;  // WAITLIST: 0 is next in line
};

inline const char* toString(BerthType type) {
    switch (type) {
        case BerthType::LOWER:      return "LOWER";
        case BerthType::MIDDLE:     return "MIDDLE";
        case BerthType::UPPER:      return "UPPER";
        case BerthType::SIDE_LOWER: return "SIDE_LOWER";
    }
    return "UNKNOWN";
}

inline const char* toString(PassengerStatus status) {
    switch (status) {
        case PassengerStatus::CONFIRMED: return "CONFIRMED";
        case PassengerStatus::RAC:       return "RAC";
        case PassengerStatus::WAITLIST:  return "WAITLIST";
    }
    return "UNKNOWN";
}

#endif
